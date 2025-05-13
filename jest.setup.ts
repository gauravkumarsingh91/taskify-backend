// config for Jest, transpiled on the fly using ts-jest, run just after Jest is loaded and before any test is run
// (declared in Jest configuration under setupFilesAfterEnv)

// suppress logger outputs
// import { logger } from 'lib-central-logger';
// logger.silent = true;
import dotenv from 'dotenv';
dotenv.config({ path: '.env' });
