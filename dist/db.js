// 데이터베이스 연결 풀을 생성하고 관리하는 모듈
// 환경 변수에서 데이터베이스 연결 정보를 읽어와서 MySQL 연결 풀을 생성
// getPool 함수를 통해 연결 풀을 반환하며, 이미 생성된 경우 기존 풀을 반환
// 연결 풀은 애플리케이션 전반에서 재사용되어 데이터베이스 연결을 효율적으로 관리
// MySQL2 라이브러리를 사용하여 비동기적으로 데이터베이스 작업을 수행
// 환경 변수는 .env 파일에서 로드되며, 데이터베이스 호스트, 포트, 사용자, 비밀번호, 데이터베이스 이름 등을 설정
// 연결 풀의 크기는 환경 변수로 조정 가능하며, 기본값은 10으로 설정
// waitForConnections, connectionLimit, queueLimit 등의 옵션을 통해 연결 관리 방식을 설정
// 이 모듈은 데이터베이스 작업을 수행하는 다른 모듈에서 사용되며, 데이터베이스 연결을 효율적으로 관리하는 역할을 함
import 'dotenv/config';
import mysql from 'mysql2/promise';
let pool;
export function getPool() {
    if (!pool) {
        pool = mysql.createPool({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            waitForConnections: true,
            connectionLimit: Number(process.env.DB_POOL_SIZE || 10),
            queueLimit: 0
        });
    }
    return pool;
}
