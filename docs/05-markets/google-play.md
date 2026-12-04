# Google Play 출시 원장

- 계정은 Seori Apps 개인 개발자 계정 `5547060480954653351`이다. 첫 릴리스 `v1.0.0`은 내부 테스트에 배포했다. 첫 공개 후보는 배너와 전용 개인정보처리방침을 연결한 `v1.0.1`이다.
- 패키지는 `com.seorilabs.fretrelay`다. 무료 앱으로 Play Billing 없이 AdMob을 사용한다.
- 녹음이나 고객 계정 기능을 사용하지 않는다. 학습 기록은 로컬 SQLite에 저장한다. 사용자는 설정에서 로컬 기록을 지울 수 있다.
- 스토어 데이터 보안 양식은 광고 SDK의 출시 후보 설정과 Google의 데이터 공개 자료를 대조한 뒤 제출한다. 콘텐츠 등급은 실제 기능과 대상 연령에 맞춰 Play Console에서 작성한다.
- 개인정보처리방침은 [FretRelay 개인정보 처리방침](https://www.seorilabs.com/en/apps/fretrelay/privacy/)다. 연락처는 `cs@seorilabs.com`이다.
- 저장소의 `Deploy Google Play`로 서명 AAB를 빌드한다. Play 내부 트랙에서 확인한 동일한 AAB를 공개 후보로 제출하며, 중앙 릴리스 검증기와 Play Console의 실제 상태를 확인한다.
