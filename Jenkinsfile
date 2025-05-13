pipeline {
  agent any

  environment {
    DOCKER_IMAGE_BACKEND = "taskify-backend"
  }

  stages {
    stage('Checkout') {
      steps {
        git url: 'https://your-repo-url.git', branch: 'main'
      }
    }

    stage('Backend Build & Test') {
      steps {
        dir('backend') {
          sh 'npm install'
          sh 'npm run build' // Only if using TypeScript
          sh 'npm test'
        }
      }
    }

    stage('Docker Build & Push') {
      steps {
        script {
          docker.build(DOCKER_IMAGE_BACKEND, 'backend/.').push()
        }
      }
    }

    stage('Deploy') {
      steps {
        echo 'Trigger deployment to staging/production (e.g., via kubectl or SSH)'
      }
    }
  }
}
