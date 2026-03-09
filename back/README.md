## PostgreSQL 환경 구축 가이드

### 1. PostgreSQL 17 설치 (필수)

우리 프로젝트는 데이터베이스로 PostgreSQL 17 버전을 사용합니다. 각자 본인의 PC에 먼저 설치해야 합니다.

* **다운로드**: [PostgreSQL 공식 다운로드](https://www.postgresql.org/)
* **주의사항**: 설치 중 설정한 **Password**는 나중에 `.env` 파일에 적어야 하니 꼭 기억하세요.
* **환경 변수**: 설치 후 터미널에서 `psql` 명령어가 안 된다면, 설치 폴더 내 `bin` 경로를 시스템 환경 변수(Path)에 추가해야 합니다. - 그냥 SQL Shell(psql) 실행해도 됨.

### 2. 프로젝트 클론 및 패키지 설치
```bash
# 내 컴퓨터 환경에 맞게 패키지 자동 설치
uv sync
```

### 3. 로컬 데이터베이스 생성

설치한 PostgreSQL에 접속하여 프로젝트에서 사용할 DB를 생성합니다.

```sql
-- psql이나 SQL Shell에서 실행
CREATE DATABASE connectree_db;
```

### 4. 환경 변수(`.env`) 설정

프로젝트 최상단에 `.env` 파일을 새로 만들고 아래 내용을 채워주세요. (`settings.py`는 이미 세팅되어 있으니 건드리지 마세요!)

**🔑 나만의 SECRET_KEY 생성하기**
터미널에 아래 명령어를 입력해서 나온 문자열을 복사하세요.

```bash
uv run python -c 'from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())'
```

**`.env` 작성 예시** - .env.sample 참고
```env
DB_NAME=blockchain_db          # 위에서 만든 DB 이름
DB_USER=postgres               # 본인 계정명
DB_PASSWORD=본인_비밀번호      # 설치 시 설정한 비번
DB_HOST=127.0.0.1
DB_PORT=5432
SECRET_KEY='방금_생성한_랜덤_키'
DEBUG=True
```
