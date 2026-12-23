// 本番公開前に設定する値。LIFF_ID は LINE Developers で発行したもの、ENTRY_URL は求人ごとの応募フォーム。
const SETTINGS = {
  LIFF_ID: "2013314058-icBwd8Zw",
  ENTRY_URL: {
    shokucho: "https://liff.line.me/2013314058-hP8crUkJ?unique_key=CtH4L4&ts=1797844035",
    kouho: "https://liff.line.me/2013314058-hP8crUkJ?unique_key=CtH4L4&ts=1797844035",
  },
  // 「LINEで質問する」で送る文言。エルメの自動応答「お問い合わせ」に反応させる。
  ASK_TEXT: "お問い合わせ",
};

(function () {
  const DATA = window.LEAF_JOBS;
  const $ = (id) => document.getElementById(id);
  let liffReady = false;

  // 小見出しとして太字にする行（原稿の書き方に合わせる）
  const SUBHEAD = /^(▼.+▼|\d[｜│].+|■.+…|✅(必須条件|歓迎条件|こんな方にオススメ|職長とは.*|未来へ.*)|【STEP\d】.+|\d\.【.+】|【福利厚生】|【一律手当】)$/;

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function renderBody(text) {
    return text.split("\n").map((line) => {
      if (!line.trim()) return '<p class="gap"></p>';
      const cls = SUBHEAD.test(line.trim()) ? ' class="sub"' : "";
      return `<p${cls}>${escapeHtml(line)}</p>`;
    }).join("");
  }

  function currentId() {
    const id = new URLSearchParams(location.search).get("job");
    return DATA.jobs.some((j) => j.id === id) ? id : DATA.jobs[0].id;
  }

  function renderTabs(activeId) {
    $("tabs").innerHTML = DATA.jobs.map((j) => `
      <button type="button" class="tab" role="tab" data-id="${j.id}" aria-selected="${j.id === activeId}">
        ${escapeHtml(j.short)}<small>${escapeHtml(j.tagline.split("｜")[0])}</small>
      </button>`).join("");
  }

  function renderJob(id) {
    const job = DATA.jobs.find((j) => j.id === id);
    const [points, ...rest] = job.sections;
    $("job").innerHTML = `
      <section class="hero">
        <h1>${escapeHtml(job.title)}</h1>
        <div class="badges">
          <span class="badge">${escapeHtml(job.employment)}</span>
          <span class="badge">${escapeHtml(job.location)}</span>
        </div>
        <div class="salary">${escapeHtml(job.salary)}</div>
        <div class="tagline">${escapeHtml(job.tagline)}</div>
      </section>
      <section class="points">
        <h2>${escapeHtml(points.title)}</h2>
        <div class="body" style="padding:0">${renderBody(points.body)}</div>
      </section>
      <div class="sections">
        ${rest.map((s, i) => `
          <details${i === 0 ? " open" : ""}>
            <summary>${escapeHtml(s.title)}</summary>
            <div class="body">${renderBody(s.body)}</div>
          </details>`).join("")}
      </div>
      <p class="updated">${escapeHtml(DATA.company)}｜${escapeHtml(DATA.updated.replace(/-/g, "/"))} 時点の募集内容です</p>`;
    renderTabs(id);
    document.title = `${job.short}の募集要項｜${DATA.company}`;
  }

  function select(id) {
    const url = new URL(location.href);
    url.searchParams.set("job", id);
    history.replaceState(null, "", url);
    renderJob(id);
    window.scrollTo(0, 0);
  }

  function toast(message) {
    const t = $("toast");
    t.textContent = message;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  function apply() {
    const url = SETTINGS.ENTRY_URL[currentId()];
    if (!url) {
      toast("応募フォームは準備中です。LINEのトークからお問い合わせください。");
      return;
    }
    if (liffReady) {
      liff.openWindow({ url, external: false });
    } else {
      location.href = url;
    }
  }

  async function ask() {
    if (liffReady && liff.isInClient()) {
      try {
        await liff.sendMessages([{ type: "text", text: SETTINGS.ASK_TEXT }]);
        liff.closeWindow();
        return;
      } catch (e) {
        // トーク以外から開いたときは送れないので、案内だけ出す
      }
    }
    toast("このページを閉じて、トークにご質問を送ってください。");
  }

  $("tabs").addEventListener("click", (e) => {
    const tab = e.target.closest(".tab");
    if (tab) select(tab.dataset.id);
  });
  $("apply").addEventListener("click", apply);
  $("ask").addEventListener("click", ask);

  renderJob(currentId());

  if (SETTINGS.LIFF_ID && window.liff) {
    liff.init({ liffId: SETTINGS.LIFF_ID })
      .then(() => { liffReady = true; })
      .catch(() => { liffReady = false; });
  }
})();
