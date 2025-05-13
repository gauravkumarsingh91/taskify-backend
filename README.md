# 1t21-transform-processor

Horizontally scalable transformation service, managed by [`1t21-transform-manager`](/Airbus/1t21-transform-manager).

## dependencies

- [`1t21-ce-upserter`](/Airbus/1t21-ce-upserter) as the downstream database API
- RabbitMQ as the entry point to a run of the algorithm

## configuration

See [the latest `.env-example` file](/Airbus/1t21-transform-processor/blob/dev/.env-example). Copy as a sibling `.env` file and adapt to your local setup.

## RabbitMQ trigger format

### coupled with 1t21-transform-manager

A RabbitMQ message on queue `transformation-job` can be sent to trigger a process on a listening processor.

The message is described as:

```ts
interface TransformationMessage {
    // ID of the pipeline handled by the manager
    //  (stored and watched in administration.transfo_pipeline)
    transaction?: string;
    // SQL query provided by the manager's batching strategy
    query?: Upserter.Query;
    // references the configuration file's `name`
    file?: string;
    // ID of the SQL query, used for monitoring in administration.transfo_group
    group?: string;
    // for dev purposes only, overrides all other props to process one full table
    //  always considered as initialLoading, when using 1t21-transform-processor in standalone mode
    //  see "development" section below
    local?: Pipelines.ImportTable;
}
```

In deployed environments, a message contains all keys except `local` and optionally `initialLoading`.

The `transaction` (aka pipeline ID) will be a transaction identifier provided to the manager by the database API downstream.

The `query` is required to retrieve input rows.

The `file` is required to know which transformation logic to apply.

The `group` is neccessary for this service to report progress and errors to the manager through the database's `administration` schema.

The optional `initialLoading`, when `true`, tells the system to consider _all_ rows in the source table, independently from import and transformation histories. The orchestrator won't use this.

### standalone mode for local development

Locally (`NODE_ENV=local`), to use the service without [`1t21-transform-manager`](/Airbus/1t21-transform-manager) to test a table's (or view's) configuration file, one may use the following format:

```json
{"local":{"schema":"import","name":"circe_p_t042_a320_af"}}
```

In this case, the process will transform _all_ rows, unconditionally.

## monitoring

### for the manager

When coupled with [`1t21-transform-manager`](/Airbus/1t21-transform-manager), this service will expect the database behind [`1t21-ce-upserter`](/Airbus/1t21-ce-upserter) to have an `administration` schema with:

- `transfo_pipeline` filled with a row for the current pipeline/transaction
  - `id` PK sequence-based
  - `pipeline` containing a UUID (representing the pipeline/transaction, passed via RabbitMQ in `transaction`)
- `transfo_group` filled with a row for the current group (i.e. one message in RabbitMQ's `transformation-job` queue)
  - `id` PK sequence-based
  - `fk_pipeline_id` FK to `transfo_pipeline.id`
  - `group` containing a UUID (representing the set of data to be processed by the `query` passed via RabbitMQ)
  - `count` containing originally `-1`
- `transfo_error`
  - `id` PK sequence-based
  - `fk_group_id` FK to `transfo_group.id`
  - `error` able to accept the textual content of an error

The service will update the row in `transfo_group` with:
1. the total `count` of rows the `query` returned
2. regularly, the `count` to reflect the rows that have been processed

If an error happens the service will:
1. stop processing this group
2. insert the error into `transfo_error`, related to the current group
3. update `transfo_group.count` to `0` for the current group
4. acknowledge the RabbitMQ message and listen for next messages (i.e. back to square one)

### for time-delta computation (manager-controlled)

`administration.transfo_mapping_hash` stores a hash of a configuration file after a successful transformation with this file (it is simply written through the transaction channel).

`administration.transformation_history` is written outside of the transaction channel, directly. It stores when a transformation happened, and its result (successful or not).

`import.import_history` is fed by [`1t21-ce-import`](/Airbus/1t21-ce-import). It stores when an import happened, and its result (successful or not).

There are three cases controlled by `administration.transfo_mapping_hash`:
- `new` (no entry exists for this file): the engine will transform all source rows where `action` is **not** `TO_BE_DELETED`
- `changed` (the stored hash doesn't match the file): the engine will transform **all** source rows unconditonally
- `unchanged` (the stored hash matches the file): the engine will compute the **time delta**
  - source rows where `action` is not `TO_BE_DELETED` will considered if their `updatedAt` is later than the `startedat` of the last successful transformation, stored in `administration.transformation_history`
  - source rows where `action` is `TO_BE_DELETED` will be considered if their `seenAt` is later than the `startedat` of the penultimate successful import (among those that happened before the date found at the previous point), stored in `import.import_history`


