node {
    def MATTERMOST_HOOK = "https://meeting.ssafy.com/hooks/jr7dzcydcjgjzqx5znn1mg39dc"
    def TARGET_BR = env.gitlabTargetBranch ?: env.BRANCH_NAME ?: 'dev'
    def PROJ_NAME = (TARGET_BR == 'main') ? 'connectree-main' : 'connectree-dev'
    def PORT = (TARGET_BR == 'main') ? '80' : '8081'
    def SSL_PORT = (TARGET_BR == 'main') ? '443' : '8443'

    try {
        stage('Setting Environment') {
            echo "현재 타겟 브랜치: ${TARGET_BR}"
            echo "설정된 프로젝트명: ${PROJ_NAME}"
            echo "설정된 포트: ${PORT}"
        }

        stage('Checkout') {
            checkout scm
        }

        stage('Build Check') {
            dir('back') {
                sh "COMPOSE_PROJECT_NAME=${PROJ_NAME} NGINX_PORT=${PORT} docker-compose build"
            }
        }

        if (env.gitlabMergeRequestIid == null) {
            stage('Deploy') {
                dir('back') {
                    withCredentials([file(credentialsId: 'connectree-env', variable: 'ENV_FILE')]) {
                        sh "cp \$ENV_FILE .env"
                        
                        sh """
                        COMPOSE_PROJECT_NAME=${PROJ_NAME} \
                        NGINX_PORT=${PORT} \
                        NGINX_SSL_PORT=${SSL_PORT} \
                        DB_NAME=connectree \
                        DB_USER=user \
                        DB_PASSWORD=password \
                        IPFS_API=${PORT == '80' ? '5001' : '5002'} \
                        IPFS_GW=${PORT == '80' ? '8080' : '8082'} \
                        IPFS_P2P=${PORT == '80' ? '4001' : '4002'} \
                        docker-compose up -d --build
                        """
                    }
                }
            }
        }

        stage('Cleanup') {
            sh 'docker image prune -f'
        }

        stage('Success Notification') {
            def msg = (env.gitlabMergeRequestIid != null) ? 
                "✅ **[Build Check 성공]** `${TARGET_BR}` 브랜치의 빌드 테스트가 무사히 통과되었습니다! 🎉" :
                "🚀 **[Deploy 배포 성공]** `${TARGET_BR}` 브랜치의 서버가 정상적으로 배포되었습니다! 🎉"
            
            sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
        }

    } catch (Exception e) {
        stage('Failure Notification') {
            def msg = (env.gitlabMergeRequestIid != null) ?
                "❌ **[Build Check 실패]** `${TARGET_BR}` 브랜치의 빌드 테스트 중 에러가 발생했습니다. 🚨" :
                "❌ **[Deploy 배포 실패]** `${TARGET_BR}` 브랜치 배포 중 에러가 발생했습니다. 🚨"
            
            sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
        }
        throw e
    }
}