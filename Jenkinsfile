node {
    properties([gitLabConnection('gitlab-connection')])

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

    def ENV_CRED_ID = (TARGET_BR == 'main') ? 'connectree-env-main' : 'connectree-env-dev'

    try {
        updateGitlabCommitStatus(name: 'jenkins-pipeline', state: 'running')

        withCredentials([
            file(credentialsId: ENV_CRED_ID, variable: 'ENV_FILE'),
            string(credentialsId: 'mattermost-webhook-url', variable: 'MATTERMOST_HOOK')
        ]) {
            stage('Setting Environment') {
                echo "📢 실행 브랜치: ${TARGET_BR}"
                echo "📂 프로젝트명: ${PROJ_NAME}"
                echo "🚀 배포 여부: ${shouldDeploy ? 'YES (Deploy)' : 'NO (Build Check Only)'}"
            }

            stage('Checkout') {
                checkout scm
            }

            stage('Prepare .env') {
                echo "⚙️ 환경 변수 파일(.env) 세팅 중"
                sh """
                # 1. 기존에 남아있을지 모르는 파일들 싹 청소
                rm -rf .env front/.env
                
                # 2. docker-compose가 읽을 최상위 폴더에 복사
                cp '${ENV_FILE}' .env
                
                # 3. 🌟 프론트엔드 도커가 빌드할 때 읽을 수 있도록 프론트 폴더 안에도 복사
                cp '${ENV_FILE}' front/.env
                """
            }

            def composeEnvVars = """COMPOSE_PROJECT_NAME=${PROJ_NAME} \
                                    NGINX_PORT=${PORT} \
                                    NGINX_SSL_PORT=${SSL_PORT} \
                                    IPFS_API=${IPFS_API} \
                                    IPFS_GW=${IPFS_GW} \
                                    IPFS_P2P=${IPFS_P2P}"""

            stage('Build Check') {
                echo "🛠️ 전체 이미지 빌드 테스트 중..."
                sh "${composeEnvVars} docker-compose build"
            }

            if (shouldDeploy) {
                stage('Deploy') {
                    echo "🚢 실서버 배포를 시작합니다."
                    
                    sh """
                    ${composeEnvVars} docker-compose up -d --build
                    """
                }
            }

            stage('Cleanup') {
                echo "🧹 오래된 도커 이미지 정리 중..."
                sh 'docker image prune -f'
            }

            stage('Success Notification') {
                updateGitlabCommitStatus(name: 'jenkins-pipeline', state: 'success')
                def statusHeader = shouldDeploy ? "🚀 **[Deploy 성공]**" : "✅ **[Build Check 성공]**"
                def msg = "${statusHeader} `${TARGET_BR}` 브랜치 작업이 완료되었습니다! 🎉"
                
                sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
            }
        }

    } catch (Exception e) {
        withCredentials([string(credentialsId: 'mattermost-webhook-url', variable: 'MATTERMOST_HOOK')]) {
            stage('Failure Notification') {
                updateGitlabCommitStatus(name: 'jenkins-pipeline', state: 'failed')
                def statusHeader = shouldDeploy ? "❌ **[Deploy 실패]**" : "❌ **[Build Check 실패]**"
                def msg = "${statusHeader} `${TARGET_BR}` 작업 중 에러 발생: ${e.getMessage()} 🚨"
                
                sh "curl -i -X POST -H 'Content-Type: application/json' -d '{\"text\": \"${msg}\"}' ${MATTERMOST_HOOK}"
            }
        }
        throw e
    }
}