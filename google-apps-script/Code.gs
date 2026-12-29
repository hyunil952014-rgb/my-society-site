/**
 * EMPK 연구회 홈페이지 — 회원가입/참가 신청을 구글 시트에 자동 기록
 *
 * 설치 방법은 README.md의 "구글 시트 자동 연동" 항목을 그대로 따라 하시면 됩니다.
 * 이 파일은 코드를 그대로 복사해서 script.google.com 편집기에 붙여넣는 용도입니다
 * (직접 실행하는 파일이 아닙니다).
 *
 * 동작 방식:
 *   1) 홈페이지에서 누가 회원가입/참가 신청을 제출하면
 *   2) 브라우저가 이 스크립트의 웹 앱 주소로 신청 내용을 함께 보내고
 *   3) 이 스크립트가 스프레드시트에 한 줄을 추가합니다.
 *
 * 참고: 이건 Netlify Forms를 대체하는 게 아니라 "보기 편한 사본"입니다.
 * 신청이 정말 들어왔는지 확인하는 원본은 항상 Netlify Forms입니다.
 */

function doPost(e) {
  try {
    var params = parseParams_(e);
    var formType = params.formType === "참가신청" ? "참가신청" : "회원가입";
    var sheet = getOrCreateSheet_(formType);

    appendByHeader_(sheet, record_(formType, params));

    return jsonOutput_({ ok: true });
  } catch (err) {
    return jsonOutput_({ ok: false, error: String(err) });
  }
}

// Browsers send this via navigator.sendBeacon as a plain-text body
// ("key1=value1&key2=value2", URL-encoded), not as a normal form post, so
// Apps Script's automatic e.parameter parsing does not fill in — this parses
// e.postData.contents by hand instead.
function parseParams_(e) {
  var out = {};
  var raw = (e.postData && e.postData.contents) || "";
  raw.split("&").forEach(function (pair) {
    if (!pair) return;
    var idx = pair.indexOf("=");
    if (idx === -1) return;
    var key = decodeURIComponent(pair.slice(0, idx).replace(/\+/g, " "));
    var value = decodeURIComponent(pair.slice(idx + 1).replace(/\+/g, " "));
    out[key] = value;
  });
  return out;
}

function getOrCreateSheet_(formType) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var name = formType === "참가신청" ? "참가신청" : "회원가입";
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  return sheet;
}

function record_(formType, p) {
  var now = Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd HH:mm:ss");
  if (formType === "참가신청") {
    return { "접수일시": now, "행사명": p["행사명"] || "", "이름": p["이름"] || "", "소속": p["소속"] || "",
      "연락처": asText_(p["연락처"]), "이메일": p["이메일"] || "", "남기신 말씀": p["메모"] || "", "개인정보 동의": p["privacyConsent"] || "" };
  }
  return { "접수일시": now, "이름": p["name"] || "", "소속": p["affiliation"] || "", "연락처": asText_(p["phone"]),
    "이메일": p["email"] || "", "가입 동기": p["message"] || "", "면허번호": asText_(p["license"]),
    "개인정보 동의": p["privacyConsent"] || "", "협회 명단 동의": p["associationConsent"] || "" };
}

// 1행 제목에 맞춰 기록합니다. 없는 제목은 오른쪽 끝에 새로 만듭니다.
// 이미 쓰던 시트에 항목이 늘어나도 기존 열이 밀리지 않습니다.
function appendByHeader_(sheet, record) {
  var lastCol = sheet.getLastColumn();
  var headers = lastCol ? sheet.getRange(1, 1, 1, lastCol).getValues()[0] : [];
  Object.keys(record).forEach(function (key) {
    if (headers.indexOf(key) === -1) {
      headers.push(key);
      sheet.getRange(1, headers.length).setValue(key);
    }
  });
  sheet.appendRow(headers.map(function (h) {
    return Object.prototype.hasOwnProperty.call(record, h) ? record[h] : "";
  }));
}

// Sheets turns "01012345678" into the number 1012345678 and drops the
// leading 0. A leading apostrophe makes appendRow store it as text.
function asText_(v) {
  return v ? "'" + v : "";
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
