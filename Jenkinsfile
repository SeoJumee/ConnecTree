pipeline {
    agent any
    options {
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }
    
    environment {
        TARGET_BR = "${env.gitlabTargetBranch ?: env.BRANCH_NAME ?: 'dev'}"
    }

    stages {
        stage('Setting Environment') {
            steps {
                script {
                    if (TARGET_BR == 'main') {
                        env.PROJ_NAME = 'connectree-main'
                        env.PORT = '80'
                        env.SSL_PORT = '443'
                    } else {
                        env.PROJ_NAME = 'connectree-dev'
                        env.PORT = '81'
                        env.SSL_PORT = '444'
                    }
                    echo "현재 타겟 브랜치: ${TARGET_BR}"
                    echo "설정된 포트: ${env.PORT}"
                }
            }
        }

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Check') {
            steps {
                dir('back') {
                    sh "COMPOSE_PROJECT_NAME=${env.PROJ_NAME} NGINX_PORT=${env.PORT} docker-compose build"
                }
            }
        }

        stage('Deploy') {
            when {
                expression { env.gitlabMergeRequestIid == null }
            }
            steps {
                dir('back') {
                    sh """
                    COMPOSE_PROJECT_NAME=${env.PROJ_NAME} \
                    NGINX_PORT=${env.PORT} \
                    NGINX_SSL_PORT=${env.SSL_PORT} \
                    IPFS_API=${env.PORT == '80' ? '5001' : '5002'} \
                    IPFS_GW=${env.PORT == '80' ? '8080' : '8082'} \
                    IPFS_P2P=${env.PORT == '80' ? '4001' : '4002'} \
                    docker-compose up -d --build
                    """
                }
            }
        }

        stage('Cleanup') {
            steps {
                sh 'docker image prune -f'
            }
        }
    }

    post {
        success { echo "✅ ${env.TARGET_BR} 배포 성공" }
        failure { echo "❌ ${env.TARGET_BR} 배포 실패" }
    }
}