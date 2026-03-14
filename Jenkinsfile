pipeline {
    agent any
    options {
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '10'))
        gitLabConnection('jenkins-api')
    }
    
    environment {
        TARGET_BR = "${env.gitlabTargetBranch ?: env.BRANCH_NAME ?: 'dev'}"
        MATTERMOST_HOOK = "https://meeting.ssafy.com/hooks/jr7dzcydcjgjzqx5znn1mg39dc"
    }

    stages {
        stage('Hello Jenkins') {
            steps {
                echo "🎉 드디어 젠킨스가 코드를 제대로 읽고 있습니다!"
            }
        }

        stage('Setting Environment') {
            steps {
                script {
                    if (TARGET_BR == 'main') {
                        env.PROJ_NAME = 'connectree-main'
                        env.PORT = '80'
                        env.SSL_PORT = '443'
                    } else {
                        env.PROJ_NAME = 'connectree-dev'
                        env.PORT = '8081'
                        env.SSL_PORT = '8443'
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
        success {
            script {
                def msg = ""
                if (env.gitlabMergeRequestIid != null) {
                    updateGitlabCommitStatus name: 'build', state: 'success'
                    msg = "✅ **[Build Check 성공]** `${env.TARGET_BR}` 브랜치의 빌드 테스트가 무사히 통과되었습니다! 🎉"
                } else {
                    updateGitlabCommitStatus name: 'build', state: 'success'
                    msg = "🚀 **[Deploy 배포 성공]** `${env.TARGET_BR}` 브랜치의 서버가 정상적으로 배포되었습니다! 🎉"
                }
                sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
            }
        }
        failure {
            script {
                def msg = ""
                if (env.gitlabMergeRequestIid != null) {
                    updateGitlabCommitStatus name: 'build', state: 'failed'
                    msg = "❌ **[Build Check 실패]** `${env.TARGET_BR}` 브랜치의 빌드 테스트 중 에러가 발생했습니다. 🚨"
                } else {
                    updateGitlabCommitStatus name: 'build', state: 'failed'
                    msg = "❌ **[Deploy 배포 실패]** `${env.TARGET_BR}` 브랜치 배포 중 에러가 발생했습니다. 🚨"
                }
                sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
            }
        }
    }
}