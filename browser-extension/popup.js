// ポップアップUI制御

document.addEventListener('DOMContentLoaded', function() {
  loadStats();
  setupEventListeners();
});

// 統計情報を読み込み
function loadStats() {
  chrome.runtime.sendMessage({ action: 'getStudyStats' }, (response) => {
    if (response) {
      updateUI(response);
    }
  });

  // 現在の学習状態をチェック
  chrome.storage.local.get(['isStudying', 'currentSessionTime'], (result) => {
    updateStatus(result.isStudying, result.currentSessionTime);
  });
}

// UIを更新
function updateUI(stats) {
  // 今日の学習時間
  const todayMinutes = Math.round(stats.todayTime / 60000);
  document.getElementById('today-time').textContent = `${todayMinutes}分`;

  // 総学習時間
  const totalHours = Math.round(stats.totalTime / 3600000 * 10) / 10;
  document.getElementById('total-time').textContent = `${totalHours}時間`;

  // セッション数
  document.getElementById('session-count').textContent = `${stats.sessionCount}回`;
}

// 学習状態を更新
function updateStatus(isStudying, currentSessionTime = 0) {
  const statusElement = document.getElementById('status');
  const statusText = document.getElementById('status-text');

  if (isStudying) {
    statusElement.className = 'status active';
    statusElement.querySelector('.status-icon').textContent = '▶️';

    if (currentSessionTime) {
      const minutes = Math.round(currentSessionTime / 60000);
      statusText.textContent = `学習中 (${minutes}分経過)`;
    } else {
      statusText.textContent = '学習中';
    }
  } else {
    statusElement.className = 'status inactive';
    statusElement.querySelector('.status-icon').textContent = '⏸️';
    statusText.textContent = '学習停止中';
  }
}

// イベントリスナー設定
function setupEventListeners() {
  // 手動ログ追加
  document.getElementById('log-button').addEventListener('click', function() {
    const lessonName = document.getElementById('lesson-name').value;
    const studyMinutes = parseInt(document.getElementById('study-minutes').value);
    const autoCommit = document.getElementById('auto-commit').checked;

    if (!studyMinutes || studyMinutes < 1) {
      alert('学習時間を正しく入力してください（1分以上）');
      return;
    }

    // バックグラウンドに送信
    chrome.runtime.sendMessage({
      action: 'manualLog',
      lesson: lessonName || '手動記録',
      minutes: studyMinutes,
      autoCommit: autoCommit
    });

    // フォームをクリア
    document.getElementById('lesson-name').value = '';
    document.getElementById('study-minutes').value = '';

    // 成功メッセージ
    showMessage(`✅ ${studyMinutes}分の学習記録を追加しました`);

    // 統計を再読み込み
    setTimeout(loadStats, 500);
  });

  // Git手動保存
  document.getElementById('export-button').addEventListener('click', function() {
    chrome.storage.local.get(['lastSession'], (result) => {
      if (result.lastSession) {
        chrome.runtime.sendMessage({
          action: 'exportToGit',
          sessionTime: result.lastSession.duration
        });

        showMessage('📁 Gitに保存しました');
      } else {
        showMessage('❌ 保存する学習記録がありません');
      }
    });
  });
}

// メッセージ表示
function showMessage(message) {
  // 既存のメッセージを削除
  const existingMessage = document.querySelector('.message');
  if (existingMessage) {
    existingMessage.remove();
  }

  // 新しいメッセージを作成
  const messageDiv = document.createElement('div');
  messageDiv.className = 'message';
  messageDiv.style.cssText = `
    position: fixed;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    background: #28a745;
    color: white;
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 12px;
    z-index: 1000;
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  `;
  messageDiv.textContent = message;

  document.body.appendChild(messageDiv);

  // 3秒後に削除
  setTimeout(() => {
    messageDiv.remove();
  }, 3000);
}

// 定期的に統計を更新
setInterval(loadStats, 30000); // 30秒ごと