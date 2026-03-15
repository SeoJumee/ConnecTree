node {
    properties([gitLabConnection('gitlab-connection')])

    def MATTERMOST_HOOK = "https://meeting.ssafy.com/hooks/jr7dzcydcjgjzqx5znn1mg39dc"
    def TARGET_BR = env.gitlabSourceBranch ?: env.gitlabTargetBranch ?: 'dev'
    def PROJ_NAME = (TARGET_BR == 'main') ? 'connectree-main' : 'connectree-dev'
    def PORT = (TARGET_BR == 'main') ? '80' : '8081'
    def SSL_PORT = (TARGET_BR == 'main') ? '443' : '8443'
    def IPFS_API = (TARGET_BR == 'main') ? '5001' : '5002'
    def IPFS_GW = (TARGET_BR == 'main') ? '8080' : '8082'
    def IPFS_P2P = (TARGET_BR == 'main') ? '4001' : '4002'

    try {
        updateGitlabCommitStatus(name: 'jenkins-pipeline', state: 'running')

        stage('Setting Environment') {
            echo "📢 빌드 시작 브랜치: ${TARGET_BR}"
            echo "📂 프로젝트 이름: ${PROJ_NAME}"
            echo "🌐 배포 포트: ${PORT} (SSL: ${SSL_PORT})"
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
                        IPFS_API=${IPFS_API} \
                        IPFS_GW=${IPFS_GW} \
                        IPFS_P2P=${IPFS_P2P} \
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
            updateGitlabCommitStatus(name: 'jenkins-pipeline', state: 'success')

            def msg = (env.gitlabMergeRequestIid != null) ? 
                "✅ **[Build Check 성공]** `${TARGET_BR}` 브랜치의 빌드 테스트가 통과되었습니다! 🎉" :
                "🚀 **[Deploy 배포 성공]** `${TARGET_BR}` 브랜치 서버가 정상 배포되었습니다! 🎉"
            
            sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
        }

    } catch (Exception e) {
        stage('Failure Notification') {
            updateGitlabCommitStatus(name: 'jenkins-pipeline', state: 'failed')

            def msg = (env.gitlabMergeRequestIid != null) ?
                "❌ **[Build Check 실패]** `${TARGET_BR}` 브랜치의 빌드 테스트 중 에러가 발생했습니다. 🚨" :
                "❌ **[Deploy 배포 실패]** `${TARGET_BR}` 브랜치 배포 중 에러가 발생했습니다. 🚨"
                
            sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
        }
        throw e
    }
}