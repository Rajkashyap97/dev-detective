(function(){
  const clock = document.getElementById('clock');
  function tickClock(){
    clock.textContent = new Date().toLocaleTimeString('en-GB', { hour12: false });
  }
  tickClock();
  setInterval(tickClock, 1000);

  const userAInput = document.getElementById('userA');
  const userBInput = document.getElementById('userB');
  const userBField = document.getElementById('userBField');
  const searchBtn = document.getElementById('searchBtn');
  const battleSwitch = document.getElementById('battleSwitch');
  const statusLine = document.getElementById('statusLine');
  const statusText = document.getElementById('statusText');
  const results = document.getElementById('results');

  let battleMode = false;

  function setBattleMode(on){
    battleMode = on;
    battleSwitch.setAttribute('aria-checked', String(on));
    userBField.hidden = !on;
    searchBtn.textContent = on ? 'Open Both Cases' : 'Open Case';
  }
  battleSwitch.addEventListener('click', () => setBattleMode(!battleMode));
  battleSwitch.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); setBattleMode(!battleMode); }
  });

  [userAInput, userBInput].forEach(inp => {
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') runSearch(); });
  });
  searchBtn.addEventListener('click', runSearch);

  function setStatus(msg){
    if (!msg){ statusLine.classList.remove('active'); return; }
    statusText.textContent = msg;
    statusLine.classList.add('active');
  }

  // ---------- Data utilities ----------

  function formatDate(iso){
    const d = new Date(iso);
    const day = d.getDate();
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  async function fetchUser(username){
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`);
    if (res.status === 404){
      const err = new Error('User not found');
      err.notFound = true;
      throw err;
    }
    if (!res.ok){
      const err = new Error(`GitHub API error (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  async function fetchTopRepos(reposUrl, limit = 5){
    const res = await fetch(`${reposUrl}?sort=updated&per_page=100`);
    if (!res.ok) return [];
    const repos = await res.json();
    return repos
      .slice()
      .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
      .slice(0, limit);
  }

  async function fetchAllRepos(reposUrl){
    // Pull enough pages to get a reasonably complete star count without hammering the API.
    let page = 1;
    let all = [];
    while (page <= 3){
      const res = await fetch(`${reposUrl}?per_page=100&page=${page}`);
      if (!res.ok) break;
      const chunk = await res.json();
      all = all.concat(chunk);
      if (chunk.length < 100) break;
      page++;
    }
    return all;
  }

  function totalStars(repos){
    return repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  }

  // ---------- Rendering ----------

  function renderLoading(label){
    return `
      <div class="state-card">
        <div class="glyph">◐</div>
        <h4>${label}</h4>
        <p>Pulling public records from the GitHub REST API…</p>
      </div>`;
  }

  function renderError(username, err){
    if (err.notFound){
      return `
        <div class="state-card error">
          <div class="glyph">✕</div>
          <h4>No Record Found</h4>
          <p>No GitHub identity matches "${escapeHtml(username)}".</p>
          <div class="stamp">Case Closed</div>
        </div>`;
    }
    return `
      <div class="state-card error">
        <div class="glyph">!</div>
        <h4>Investigation Interrupted</h4>
        <p>${escapeHtml(err.message || 'Something went wrong contacting GitHub.')}</p>
      </div>`;
  }

  function escapeHtml(str){
    const div = document.createElement('div');
    div.textContent = str ?? '';
    return div.innerHTML;
  }

  function renderProfile(user, repos, opts = {}){
    const { tabLabel, tabClass, stars, showStars } = opts;

    const repoItems = repos.length
      ? repos.map(r => `
          <li>
            <a href="${r.html_url}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.name)}</a>
            <span class="repo-star">★ ${r.stargazers_count ?? 0}</span>
          </li>`).join('')
      : `<li><span style="color:var(--ink-dim)">No public repositories on file.</span></li>`;

    return `
      <div class="file">
        ${tabLabel ? `<span class="file-tab ${tabClass || ''}">${tabLabel}</span>` : ''}
        <div class="file-body">
          <div class="profile-head">
            <img class="avatar" src="${user.avatar_url}" alt="${escapeHtml(user.login)} avatar" />
            <div class="profile-meta">
              <p class="profile-name">${escapeHtml(user.name || user.login)} <span class="profile-login">@${escapeHtml(user.login)}</span></p>
              ${user.bio ? `<p class="profile-bio">${escapeHtml(user.bio)}</p>` : ''}
            </div>
          </div>

          <dl class="meta-grid">
            <div class="meta-item">
              <dt>Joined</dt>
              <dd>${formatDate(user.created_at)}</dd>
            </div>
            <div class="meta-item">
              <dt>Public Repos</dt>
              <dd>${user.public_repos}</dd>
            </div>
            <div class="meta-item">
              <dt>Followers</dt>
              <dd>${user.followers}</dd>
            </div>
            <div class="meta-item">
              <dt>Portfolio</dt>
              <dd>${user.blog ? `<a href="${user.blog.startsWith('http') ? user.blog : 'https://' + user.blog}" target="_blank" rel="noopener noreferrer">${escapeHtml(user.blog)}</a>` : '<span style="color:var(--ink-dim)">Not on file</span>'}</dd>
            </div>
          </dl>

          ${showStars ? `
          <div class="stars-total">
            <span>Total Stars Across Repos</span>
            <strong>${stars}</strong>
          </div>` : ''}

          <div class="evidence-log">
            <h3>Evidence Log — 5 Most Recent Repos</h3>
            <ul>${repoItems}</ul>
          </div>
        </div>
      </div>`;
  }

  // ---------- Search flows ----------

  async function runSearch(){
    const usernameA = userAInput.value.trim();
    if (!usernameA){ userAInput.focus(); return; }

    searchBtn.disabled = true;

    if (battleMode){
      const usernameB = userBInput.value.trim();
      if (!usernameB){ userBInput.focus(); searchBtn.disabled = false; return; }
      await runBattle(usernameA, usernameB);
    } else {
      await runSingle(usernameA);
    }

    searchBtn.disabled = false;
  }

  async function runSingle(username){
    results.className = 'results';
    setStatus('Accessing GitHub records…');
    results.innerHTML = renderLoading(`Pulling case file for "${username}"`);

    try{
      const user = await fetchUser(username);
      setStatus('Cross-referencing repositories…');
      const repos = await fetchTopRepos(user.repos_url);
      results.innerHTML = renderProfile(user, repos, {});
    } catch(err){
      results.innerHTML = renderError(username, err);
    } finally {
      setStatus(null);
    }
  }

  async function runBattle(usernameA, usernameB){
    results.className = 'results battle';
    setStatus('Accessing GitHub records for both suspects…');
    results.innerHTML = renderLoading(`Pulling case files for "${usernameA}" and "${usernameB}"`) + renderLoading('Standing by');

    try{
      const [userAResult, userBResult] = await Promise.all([
        loadFullCase(usernameA),
        loadFullCase(usernameB)
      ]);

      renderBattleResults(userAResult, userBResult);
    } catch(err){
      // Shouldn't normally reach here since loadFullCase catches its own errors,
      // but guard against unexpected network failures.
      results.innerHTML = renderError('one of the suspects', err) + '';
    } finally {
      setStatus(null);
    }
  }

  async function loadFullCase(username){
    try{
      const user = await fetchUser(username);
      const [topRepos, allRepos] = await Promise.all([
        fetchTopRepos(user.repos_url),
        fetchAllRepos(user.repos_url)
      ]);
      const stars = totalStars(allRepos);
      return { ok: true, username, user, topRepos, stars };
    } catch(err){
      return { ok: false, username, err };
    }
  }

  function renderBattleResults(a, b){
    if (!a.ok && !b.ok){
      results.innerHTML = renderError(a.username, a.err) + renderError(b.username, b.err);
      return;
    }
    if (!a.ok){
      results.innerHTML = renderError(a.username, a.err) + renderProfile(b.user, b.topRepos, { stars: b.stars, showStars: true });
      return;
    }
    if (!b.ok){
      results.innerHTML = renderProfile(a.user, a.topRepos, { stars: a.stars, showStars: true }) + renderError(b.username, b.err);
      return;
    }

    let aTab, bTab, aClass = '', bClass = '';
    if (a.stars > b.stars){
      aTab = 'Winner · Most Stars'; bTab = 'Runner-Up';
      aClass = 'win'; bClass = 'lose';
    } else if (b.stars > a.stars){
      aTab = 'Runner-Up'; bTab = 'Winner · Most Stars';
      aClass = 'lose'; bClass = 'win';
    } else {
      aTab = 'Tied'; bTab = 'Tied';
    }

    results.innerHTML =
      renderProfile(a.user, a.topRepos, { tabLabel: aTab, tabClass: aClass, stars: a.stars, showStars: true }) +
      renderProfile(b.user, b.topRepos, { tabLabel: bTab, tabClass: bClass, stars: b.stars, showStars: true });
  }

})();
