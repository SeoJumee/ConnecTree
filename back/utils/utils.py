import json

def get_abi(file_path):
    try:
        with open(file_path, 'r') as f:
            artifact = json.load(f)
            return artifact.get('abi', [])
    except (FileNotFoundError, json.JSONDecodeError) as e:
        print(f"ABI 로드 실패: {e}")
        return []