// バックグラウンドサービスワーカー

// 学習セッション管理
let currentSession = {
  isActive: false,
  startTime: null,
  totalTime: 0,
  lessons: []
};

// インストール時の初期化
chrome.runtime.onInstalled.addListener(() => {
  console.log('AWS CLF学習記録拡張機能がインストールされました');

  // 初期設定
  chrome.storage.local.set({
    totalStudyTime: 0,
    studySessions: [],
    settings: {
      autoCommit: true,
      gitDirectory: 'C:\\Users\\shink\\aws-clf'
    }
  });
});

// コンテンツスクリプトからのメッセージを処理
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'studyStarted':
      handleStudyStart(message);
      break;

    case 'studyEnded':
      handleStudyEnd(message);
      break;

    case 'getStudyStats':
      getStudyStats(sendResponse);
      return true; // 非同期レスポンス

    case 'manualLog':
      handleManualLog(message);
      break;

    case 'exportToGit':
      exportToGit(message);
      break;
  }
});

// 学習開始処理
function handleStudyStart(data) {
  currentSession = {
    isActive: true,
    startTime: data.timestamp,
    currentLesson: data.lesson,
    totalTime: 0
  };

  console.log(`📚 学習開始: ${data.lesson}`);

  // 通知表示
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon-48.png',
    title: 'AWS CLF学習記録',
    message: `学習開始: ${data.lesson}`
  });
}

// 学習終了処理
function handleStudyEnd(data) {
  if (!currentSession.isActive) return;

  const sessionData = {
    date: new Date().toISOString().split('T')[0],
    startTime: currentSession.startTime,
    endTime: Date.now(),
    duration: data.sessionTime,
    lesson: data.lesson || currentSession.currentLesson,
    totalTime: data.totalTime
  };

  // セッションデータを保存
  saveSessionData(sessionData);

  // 学習セッション終了
  currentSession.isActive = false;

  const minutes = Math.round(data.sessionTime / 60000);
  console.log(`📝 学習終了: ${minutes}分`);

  // 通知表示
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon-48.png',
    title: 'AWS CLF学習記録',
    message: `学習終了: ${minutes}分間`
  });

  // 自動Git保存
  chrome.storage.local.get(['settings'], (result) => {
    if (result.settings?.autoCommit) {
      exportToGit({ sessionTime: data.sessionTime });
    }
  });
}

// セッションデータ保存
function saveSessionData(sessionData) {
  chrome.storage.local.get(['studySessions', 'totalStudyTime'], (result) => {
    const sessions = result.studySessions || [];
    const totalTime = (result.totalStudyTime || 0) + sessionData.duration;

    sessions.push(sessionData);

    chrome.storage.local.set({
      studySessions: sessions,
      totalStudyTime: totalTime,
      lastSession: sessionData
    });
  });
}

// 学習統計取得
function getStudyStats(sendResponse) {
  chrome.storage.local.get(['studySessions', 'totalStudyTime'], (result) => {
    const sessions = result.studySessions || [];
    const totalTime = result.totalStudyTime || 0;

    // 今日の学習時間
    const today = new Date().toISOString().split('T')[0];
    const todaySessions = sessions.filter(s => s.date === today);
    const todayTime = todaySessions.reduce((sum, s) => sum + s.duration, 0);

    // 週間学習時間
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const weekSessions = sessions.filter(s => s.date >= weekAgo);
    const weekTime = weekSessions.reduce((sum, s) => sum + s.duration, 0);

    sendResponse({
      totalTime: totalTime,
      todayTime: todayTime,
      weekTime: weekTime,
      sessionCount: sessions.length,
      todaySessionCount: todaySessions.length,
      lastSession: result.lastSession
    });
  });
}

// 手動ログ記録
function handleManualLog(data) {
  const sessionData = {
    date: new Date().toISOString().split('T')[0],
    startTime: Date.now() - (data.minutes * 60000),
    endTime: Date.now(),
    duration: data.minutes * 60000,
    lesson: data.lesson || '手動記録',
    manual: true
  };

  saveSessionData(sessionData);

  // Git保存
  if (data.autoCommit) {
    exportToGit({ sessionTime: sessionData.duration });
  }
}

// Git出力
function exportToGit(data) {
  const minutes = Math.round(data.sessionTime / 60000);

  // Native Messagingを使用してPythonスクリプトを実行
  // または、ファイルダウンロードでログファイルを作成
  const logData = {
    date: new Date().toISOString().split('T')[0],
    time: new Date().toISOString(),
    duration: minutes,
    action: 'auto_export'
  };

  // ログファイルとしてダウンロード
  const blob = new Blob([JSON.stringify(logData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  chrome.downloads.download({
    url: url,
    filename: `aws-clf-log-${logData.date}.json`,
    saveAs: false
  });

  console.log(`📁 学習ログをエクスポート: ${minutes}分`);
}

// 定期的な統計更新（5分ごと）
setInterval(() => {
  if (currentSession.isActive) {
    const currentTime = Date.now() - currentSession.startTime;
    chrome.storage.local.set({
      currentSessionTime: currentTime
    });
  }
}, 5 * 60 * 1000);