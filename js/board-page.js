// Shared list/detail rendering for the notice, education and resource boards.
// Each page calls initBoardPage() with the bits that differ.

const PAGE_SIZE = 15;

// Members-only posts hide their attachments from signed-out visitors.
// Note: this is an interface restriction, not file-level security — see README.
function membersNoticeHtml() {
  return `
    <div class="members-notice">
      <p>이 자료는 연구회 회원에게만 제공됩니다. 로그인 후 첨부파일을 내려받으실 수 있습니다.</p>
      <button type="button" class="auth-btn" id="members-login-btn">로그인</button>
      <a class="search-clear" href="/join.html">회원가입 신청</a>
    </div>`;
}

// Education and conference posts can collect applications straight from the page.
// Netlify Forms picks the submission up from the static form in apply-success.html.
// Unless the post opts out, only signed-in members see the form; everyone else
// gets the sign-up steps instead.
function applyBoxHtml(item, user) {
  if (!item.applyEnabled) return "";
  const loginRequired = item.applyLoginRequired !== false;
  if (loginRequired && !user) return applyGateHtml(item);

  const name = (user && user.user_metadata && user.user_metadata.full_name) || "";
  const email = (user && user.email) || "";
  return `
    <div class="apply-box" id="apply">
      <h3 class="attachments-title">참가 신청</h3>
      <form name="event-application" method="POST" data-netlify="true"
            netlify-honeypot="bot-field" action="/apply-success.html" class="apply-form">
        <input type="hidden" name="form-name" value="event-application" />
        <input type="hidden" name="formType" value="참가신청" />
        <input type="hidden" name="행사명" value="${escapeHtml(item.title)}" />
        <p class="hp-field"><label>비워두세요: <input name="bot-field" /></label></p>

        <label class="form-label" for="apply-name">이름 *</label>
        <input class="form-input" type="text" id="apply-name" name="이름" value="${escapeHtml(name)}" required />

        <label class="form-label" for="apply-affiliation">소속 *</label>
        <input class="form-input" type="text" id="apply-affiliation" name="소속" required />

        <label class="form-label" for="apply-phone">연락처 *</label>
        <input class="form-input" type="tel" id="apply-phone" name="연락처" required />

        <label class="form-label" for="apply-email">이메일 *</label>
        <input class="form-input" type="email" id="apply-email" name="이메일" value="${escapeHtml(email)}" required />

        <label class="form-label" for="apply-memo">남기실 말씀 (선택)</label>
        <textarea class="form-input" id="apply-memo" name="메모" rows="3"></textarea>

        <div class="consent">
          <p class="consent-title">개인정보 수집·이용 안내</p>
          <ul>
            <li>수집 항목: 이름, 소속, 연락처, 이메일, 남기실 말씀(선택)</li>
            <li>이용 목적: 참가 신청 확인, 행사 운영과 안내</li>
            <li>보유 기간: 행사 종료 후 1년</li>
            <li>보관 위치: Netlify·Google 서비스(국외 서버)</li>
            <li>동의를 거부할 수 있으며, 거부하면 참가 신청을 할 수 없습니다.</li>
          </ul>
          <label class="consent-check">
            <input type="checkbox" name="privacyConsent" value="동의" required />
            <span>[필수] 개인정보 수집·이용에 동의합니다.</span>
          </label>
        </div>
        <button type="submit" class="form-submit">신청하기</button>
      </form>
    </div>`;
}

function applyGateHtml(item) {
  return `
    <div class="apply-box" id="apply">
      <h3 class="attachments-title">참가 신청</h3>
      <div class="apply-gate">
        <p class="apply-gate-lead">
          참가 신청은 <strong>회원 로그인 후</strong> 이 페이지에서 하실 수 있습니다.
        </p>
        <ol class="apply-steps">
          <li>
            <span class="step-num">1</span>
            <div><strong>회원가입 신청</strong>
              <span>이름·면허번호·소속·연락처·이메일을 입력해 주세요.</span></div>
          </li>
          <li>
            <span class="step-num">2</span>
            <div><strong>초대 메일 확인</strong>
              <span>운영진 확인 후 이메일로 초대 메일을 보내드립니다. 받은편지함에 없으면 스팸함도 확인해 주세요.</span></div>
          </li>
          <li>
            <span class="step-num">3</span>
            <div><strong>비밀번호 설정 후 참가 신청</strong>
              <span>메일의 링크에서 비밀번호를 정하면 로그인되고, 이 페이지에 신청서가 열립니다.</span></div>
          </li>
        </ol>
        <div class="apply-gate-actions">
          <a class="gate-btn gate-btn-primary" id="gate-join"
             href="/join.html?event=${encodeURIComponent(item.id)}">회원가입 신청하기</a>
          <button type="button" class="gate-btn gate-btn-secondary" id="gate-login">이미 회원이에요 · 로그인</button>
        </div>
      </div>
    </div>`;
}

function attachmentsHtml(attachments) {
  if (!attachments || !attachments.length) return "";
  const rows = attachments
    .map(
      (a) => `
      <li>
        <a href="${escapeHtml(a.file)}" download>
          <span class="attach-icon" aria-hidden="true">↓</span>
          <span class="attach-name">${escapeHtml(a.name)}</span>
        </a>
      </li>`
    )
    .join("");
  return `
    <div class="attachments">
      <h3 class="attachments-title">첨부파일</h3>
      <ul class="attachment-list">${rows}</ul>
    </div>`;
}

// Newest first, but anything pinned floats to the top.
function sortItems(items) {
  return items.slice().sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return a.date < b.date ? 1 : -1;
  });
}

function matchesQuery(item, q) {
  if (!q) return true;
  const haystack = [
    item.title,
    item.category,
    // bodyHtml is generated markup; strip tags so searches hit the words only.
    String(item.bodyHtml || "").replace(/<[^>]*>/g, " "),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q.toLowerCase());
}

function initBoardPage({ path, wrapperKey, page, emptyText, labels }) {
  const container = document.getElementById("board-container");
  let site = null; // filled in below; renderDetail() needs it for the apply form
  let authBound = false;

  (async function () {
    site = await initLayout();
    const orgName = site ? site.orgName : "연구회";

    let items = [];
    try {
      const data = await fetchJSON(path);
      items = data[wrapperKey] || [];
    } catch (e) {
      console.error(e);
      container.innerHTML = '<p class="empty-state">목록을 불러오지 못했습니다.</p>';
      document.title = `${labels.title} | ${orgName}`;
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");

    if (id) {
      renderDetail(items.find((n) => String(n.id) === String(id)), orgName);
      return;
    }

    document.title = `${labels.title} | ${orgName}`;
    renderList(items, params.get("q") || "", Number(params.get("page")) || 1);
  })();

  function renderDetail(item, orgName) {
    if (!item) {
      container.innerHTML = `
        <a class="back-link" href="${page}">&larr; 목록으로</a>
        <p class="empty-state">존재하지 않는 게시물입니다.</p>`;
      document.title = `${labels.title} | ${orgName}`;
      return;
    }
    document.title = `${item.title} | ${orgName}`;
    const user = currentUser();
    const locked = item.membersOnly && !user;
    container.innerHTML = `
      <a class="back-link" href="${page}">&larr; 목록으로</a>
      <article class="notice-detail">
        <h2>${item.membersOnly ? '<span class="members-badge">회원전용</span>' : ""}${escapeHtml(item.title)}</h2>
        <div class="notice-meta">${escapeHtml(item.category || "")} · ${escapeHtml(item.date)}</div>
        <div class="notice-body rich">${item.bodyHtml || ""}</div>
        ${locked ? membersNoticeHtml() : attachmentsHtml(item.attachments)}
        ${applyBoxHtml(item, user)}
      </article>`;

    const openLogin = () => window.netlifyIdentity && window.netlifyIdentity.open("login");
    const loginBtn = document.getElementById("members-login-btn");
    if (loginBtn) loginBtn.addEventListener("click", openLogin);
    const gateLogin = document.getElementById("gate-login");
    if (gateLogin) gateLogin.addEventListener("click", openLogin);
    // Leaving to sign up: come back here once the invite is accepted.
    const gateJoin = document.getElementById("gate-join");
    if (gateJoin) gateJoin.addEventListener("click", () => rememberReturnTo());

    // Re-render when the sign-in state changes so files and the apply form
    // appear (or disappear) without a reload. Bound once per page.
    if (!authBound && window.netlifyIdentity && (item.membersOnly || item.applyEnabled)) {
      authBound = true;
      ["init", "login", "logout"].forEach((ev) =>
        window.netlifyIdentity.on(ev, () => renderDetail(item, orgName))
      );
    }

    // Mirror the application to a Google Sheet if the admin configured one.
    // This does not touch the native submit — Netlify Forms still gets it
    // even if the beacon fails or the webhook URL isn't set.
    const applyForm = document.querySelector('form[name="event-application"]');
    const sheetsUrl = site && site.integrations && site.integrations.sheetsWebhookUrl;
    if (applyForm && sheetsUrl) {
      applyForm.addEventListener("submit", () => sendToSheetsWebhook(applyForm, sheetsUrl));
    }
  }

  function renderList(allItems, query, pageNum) {
    const filtered = sortItems(allItems).filter((n) => matchesQuery(n, query));
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const current = Math.min(Math.max(1, pageNum), totalPages);
    const slice = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

    const searchBar = `
      <form class="board-search" id="board-search" role="search">
        <input type="search" name="q" id="board-search-input"
               placeholder="제목·내용 검색" value="${escapeHtml(query)}"
               aria-label="${escapeHtml(labels.title)} 검색" />
        <button type="submit">검색</button>
        ${query ? `<a class="search-clear" href="${page}">검색 취소</a>` : ""}
      </form>`;

    if (filtered.length === 0) {
      container.innerHTML = `
        ${searchBar}
        <p class="empty-state">${query ? `‘${escapeHtml(query)}’에 대한 검색 결과가 없습니다.` : emptyText}</p>`;
      bindSearch();
      return;
    }

    const rows = slice
      .map(
        (n) => `
      <a class="notice-row" href="${page}?id=${encodeURIComponent(n.id)}">
        <span class="notice-category">${escapeHtml(n.category || "일반")}</span>
        <span class="notice-title">
          ${n.pinned ? '<span class="pin-badge">중요</span>' : ""}
          ${n.membersOnly ? '<span class="members-badge">회원전용</span>' : ""}
          ${escapeHtml(n.title)}
          ${n.attachments && n.attachments.length ? '<span class="attach-mark" title="첨부파일 있음">📎</span>' : ""}
        </span>
        <span class="notice-date">${escapeHtml(n.date)}</span>
      </a>`
      )
      .join("");

    container.innerHTML = `
      ${searchBar}
      ${query ? `<p class="search-summary">‘${escapeHtml(query)}’ 검색 결과 ${filtered.length}건</p>` : ""}
      <div class="notice-list">${rows}</div>
      ${paginationHtml(current, totalPages, query)}`;
    bindSearch();
  }

  function paginationHtml(current, totalPages, query) {
    if (totalPages <= 1) return "";
    const href = (p) => {
      const qs = new URLSearchParams();
      if (query) qs.set("q", query);
      if (p > 1) qs.set("page", String(p));
      const s = qs.toString();
      return s ? `${page}?${s}` : page;
    };
    const links = [];
    for (let p = 1; p <= totalPages; p++) {
      links.push(
        `<a class="page-link ${p === current ? "active" : ""}" href="${href(p)}">${p}</a>`
      );
    }
    return `
      <nav class="pagination" aria-label="페이지">
        ${current > 1 ? `<a class="page-link" href="${href(current - 1)}">이전</a>` : ""}
        ${links.join("")}
        ${current < totalPages ? `<a class="page-link" href="${href(current + 1)}">다음</a>` : ""}
      </nav>`;
  }

  function bindSearch() {
    const form = document.getElementById("board-search");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.getElementById("board-search-input").value.trim();
      window.location.href = q ? `${page}?q=${encodeURIComponent(q)}` : page;
    });
  }
}
