# 밤등대 · Night Beacon

안개 낀 항구에서 등대지기가 빛 조각을 모으며 버티는 세로형 도트 생존 게임입니다. 화면을 누르고 끌어 이동하면 무기가 자동으로 공격합니다. 첫 보스는 3분에 등장합니다.

<p>
  <img src="preview/home.png" width="210" alt="등대지기와 밤바다가 보이는 첫 화면">
  <img src="preview/growth.png" width="210" alt="출격 전 스킬 선택">
  <img src="preview/battle.png" width="210" alt="파도칼 전투와 적 공격 예고">
</p>

## 왜 만들었나요?

같은 기획을 한 에이전트와 여러 에이전트가 각각 구현하면 무엇이 달라지는지 비교했습니다. 밤등대는 **Codex 한 세션이 구현과 검증을 맡은 다이렉트 실험작**입니다. 팀으로 제작한 [잿빛 조수](https://github.com/endyd9/ember-tide)와 기획을 공유합니다.

## 어떻게 만들었나요?

JavaScript와 HTML Canvas로 전투와 화면을 만들고 Android WebView와 iOS WKWebView에 내장했습니다. Python 서버가 Node.js로 같은 전투 코드를 실행해 플레이 기록을 재현하고, 점수와 보상을 SQLite에 저장합니다.

## 실행

Python 3.10 이상과 Node.js 18 이상이 필요합니다. 저장소 루트에서 아래 명령을 실행하고 [밤등대 열기](http://127.0.0.1:8787/)를 누르세요.

```sh
python3 server.py
```

Mac에서 같은 Wi-Fi의 휴대폰으로 플레이하려면 대신 `./Play.command`를 실행하고 터미널에 표시된 주소를 여세요. 이 방식은 모든 네트워크 인터페이스에서 HTTP 연결을 받으므로 신뢰하는 사설망에서만 사용하세요. 서버는 `Ctrl+C`로 종료합니다.

[Android 빌드 스크립트](android/build.sh)와 [iOS Xcode 프로젝트](ios/NightBeacon.xcodeproj)를 포함합니다. 실험용 소스이며 기기용 서명과 공개 서버는 제공하지 않습니다.
