// CloudTech学習時間追跡スクリプト

let startTime = null;
let lastActivity = Date.now();
let currentLesson = null;
let totalStudyTime = 0;

// 学習開始を検出
function detectStudyStart() {
  // 動画プレイヤーやレッスンページを検出
  const videoPlayer = document.querySelector('video');
  const lessonContent = document.querySelector('[class*="lesson"], [class*="video"], [class*="content"]');

  if (videoPlayer || lessonContent) {
    if (!startTime) {
      startTime = Date.now();
      console.log('📚 学習開始を検出');

      // レッスン名を取得
      const titleElement = document.querySelector('h1, h2, .title, [class*="title"]');
      currentLesson = titleElement ? titleElement.textContent.trim() : 'レッスン名不明';

      // ストレージに保存
      chrome.storage.local.set({
        sessionStart: startTime,
        currentLesson: currentLesson,
        isStudying: true
      });

      // バックグラウンドに通知
      chrome.runtime.sendMessage({
        action: 'studyStarted',
        lesson: currentLesson,
        timestamp: startTime
      });
    }
  }
}

// 学習終了を検出
function detectStudyEnd() {
  // ページを離れる、非アクティブになる
  if (startTime) {
    const sessionTime = Date.now() - startTime;
    totalStudyTime += sessionTime;

    console.log(`📝 学習セッション終了: ${Math.round(sessionTime / 60000)}分`);

    // ストレージを更新
    chrome.storage.local.set({
      lastSessionTime: sessionTime,
      totalStudyTime: totalStudyTime,
      isStudying: false,
      lastActivity: Date.now()
    });

    // バックグラウンドに通知
    chrome.runtime.sendMessage({
      action: 'studyEnded',
      sessionTime: sessionTime,
      totalTime: totalStudyTime,
      lesson: currentLesson
    });

    startTime = null;
  }
}

// アクティビティ追跡
function trackActivity() {
  lastActivity = Date.now();

  // 長時間非アクティブの場合は学習終了とみなす
  setTimeout(() => {
    if (Date.now() - lastActivity > 300000) { // 5分間非アクティブ
      detectStudyEnd();
    }
  }, 300000);
}

// 動画プレイヤーのイベント監視
function monitorVideoPlayer() {
  const video = document.querySelector('video');
  if (video) {
    video.addEventListener('play', () => {
      console.log('▶️ 動画再生開始');
      detectStudyStart();
    });

    video.addEventListener('pause', () => {
      console.log('⏸️ 動画一時停止');
      trackActivity();
    });

    video.addEventListener('ended', () => {
      console.log('✅ 動画視聴完了');
      trackActivity();
    });
  }
}

// ページの変更を監視
function observePageChanges() {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        // 新しい動画プレイヤーが追加された場合
        monitorVideoPlayer();

        // レッスンページの変更を検出
        detectStudyStart();
      }
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// イベントリスナー設定
document.addEventListener('DOMContentLoaded', () => {
  detectStudyStart();
  monitorVideoPlayer();
});

// マウス・キーボードアクティビティを監視
document.addEventListener('mousemove', trackActivity);
document.addEventListener('keydown', trackActivity);
document.addEventListener('scroll', trackActivity);
document.addEventListener('click', trackActivity);

// ページを離れる時
window.addEventListener('beforeunload', detectStudyEnd);
window.addEventListener('blur', detectStudyEnd);

// ページ読み込み時にセッション復元
chrome.storage.local.get(['sessionStart', 'isStudying', 'currentLesson'], (result) => {
  if (result.isStudying && result.sessionStart) {
    startTime = result.sessionStart;
    currentLesson = result.currentLesson;
    console.log('📚 学習セッションを復元');
  }
});

// ページ変更の監視開始
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', observePageChanges);
} else {
  observePageChanges();
}

console.log('🚀 AWS CLF学習記録拡張機能が開始されました');