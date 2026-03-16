node {
    properties([gitLabConnection('gitlab-connection')])

    def MATTERMOST_HOOK = "https://meeting.ssafy.com/hooks/jr7dzcydcjgjzqx5znn1mg39dc"
    
    def TARGET_BR = env.gitlabTargetBranch ?: env.gitlabSourceBranch ?: 'dev'
    def PROJ_NAME = (TARGET_BR == 'main') ? 'connectree-main' : 'connectree-dev'
    def PORT = (TARGET_BR == 'main') ? '80' : '8081'
    def SSL_PORT = (TARGET_BR == 'main') ? '443' : '8443'
    def IPFS_API = (TARGET_BR == 'main') ? '5001' : '5002'
    def IPFS_GW = (TARGET_BR == 'main') ? '8080' : '8082'
    def IPFS_P2P = (TARGET_BR == 'main') ? '4001' : '4002'

    def isPush = (env.gitlabMergeRequestIid == null)
    def isTargetBranch = (TARGET_BR == 'main' || TARGET_BR == 'dev')
    def shouldDeploy = isPush && isTargetBranch

    try {
        updateGitlabCommitStatus(name: 'jenkins-pipeline', state: 'running')

        stage('Setting Environment') {
            echo "📢 대상 브랜치: ${TARGET_BR}"
            echo "❓ 배포 여부: ${shouldDeploy ? 'YES 🚀' : 'NO (Build Check only) 🔍'}"
        }

        stage('Checkout') {
            checkout scm
        }

        stage('Build Check') {
            dir('back') {
                sh "COMPOSE_PROJECT_NAME=${PROJ_NAME} NGINX_PORT=${PORT} docker-compose build"
            }
        }

        if (shouldDeploy) {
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
            def statusHeader = shouldDeploy ? "🚀 **[Deploy 성공]**" : "✅ **[Build Check 성공]**"
            def msg = "${statusHeader} `${TARGET_BR}` 브랜치 작업이 정상적으로 완료되었습니다! 🎉"
            
            sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
        }

    } catch (Exception e) {
        stage('Failure Notification') {
            updateGitlabCommitStatus(name: 'jenkins-pipeline', state: 'failed')
            def statusHeader = shouldDeploy ? "❌ **[Deploy 실패]**" : "❌ **[Build Check 실패]**"
            def msg = "${statusHeader} `${TARGET_BR}` 브랜치 작업 중 에러가 발생했습니다. 🚨"
            
            sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
        }
        throw e
    }
}