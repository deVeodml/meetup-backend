// 포트로 들어온 신호를 받아서 서버를 시작하는 코드
// 환경 변수에서 PORT를 읽어오고, 기본값은 8080으로 설정
// createApp 함수를 호출하여 Express 앱을 생성하고, 해당 포트에서 리스닝을 시작
// 서버가 시작되면 콘솔에 API가 실행 중임을 알리는 메시지를 출력

import 'dotenv/config';
import { createApp } from './app';

const PORT = Number(process.env.PORT || 8080);
createApp().listen(PORT, () => console.log(`API up on http://localhost:${PORT}`));


