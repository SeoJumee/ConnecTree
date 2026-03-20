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

    try {
        updateGitlabCommitStatus(name: 'jenkins-pipeline', state: 'running')

        withCredentials([
            file(credentialsId: 'connectree-env', variable: 'ENV_FILE'),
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

            stage('Compile Contracts') {
                echo "⚙️ 스마트 컨트랙트 컴파일 시작"
                sh '''
                # 1. 컴파일 전용 일회용 Dockerfile 만들기
                cat <<EOF > Dockerfile.compile
FROM node:22
WORKDIR /app
COPY blockchain/ ./
RUN npm install && npx hardhat compile
EOF
                                
                docker build -t temp-compile-image -f Dockerfile.compile .
                
                docker create --name temp-compile-container temp-compile-image
                docker cp temp-compile-container:/app/artifacts ./blockchain/artifacts
                
                docker rm temp-compile-container
                docker rmi temp-compile-image
                rm Dockerfile.compile
                '''
            }

            stage('Build Check') {
                echo "🛠️ 전체 이미지 빌드 테스트 중..."
                sh "COMPOSE_PROJECT_NAME=${PROJ_NAME} NGINX_PORT=${PORT} docker-compose build"
            }

            if (shouldDeploy) {
                stage('Deploy') {
                    echo "🚢 실서버 배포를 시작합니다."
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