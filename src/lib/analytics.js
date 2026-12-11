// Plausible Analytics 自定义事件追踪 + 站内事件留存
// 安全调用：如果 Plausible 未加载，仅写入站内留存，静默跳过上报

// 站内留存配置
const STORAGE_KEY = 'repeater_analytics_events';
const MAX_EVENTS = 500;

// 内存队列（localStorage 不可用时的回退，也可作为本次会话的即时缓存）
const memoryQueue = [];

/**
 * 读取当前页面路径
 */
function getCurrentPath() {
  if (typeof window === 'undefined' || !window.location) return '/';
  return window.location.pathname + window.location.search;
}

/**
 * 从 localStorage 读取已留存的事件，失败时返回内存队列
 */
function readStoredEvents() {
  if (typeof window === 'undefined') return [...memoryQueue];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...memoryQueue];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...memoryQueue];
  } catch {
    return [...memoryQueue];
  }
}

/**
 * 写入站内留存：先尝试 localStorage，失败则保留在内存队列
 * @param {{name: string, props: Object, path: string, timestamp: string}} entry
 */
function storeEvent(entry) {
  memoryQueue.push(entry);
  if (memoryQueue.length > MAX_EVENTS) memoryQueue.splice(0, memoryQueue.length - MAX_EVENTS);

  if (typeof window === 'undefined') return;
  try {
    const events = readStoredEvents();
    events.push(entry);
    if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch {
    // localStorage 不可用（隐私模式/配额满等），事件仍保留在内存队列中
  }
}

/**
 * 追踪自定义事件：上报已配置的统计后端，同时写入站内留存
 * @param {string} eventName - 事件名称（使用小写+下划线）
 * @param {Object} props - 可选的事件属性
 */
export function trackEvent(eventName, props = {}) {
  if (typeof window === 'undefined') return;
  // 站内留存（无论是否有外部统计后端，都先记录，保证漏斗可读）
  storeEvent({
    name: eventName,
    props,
    path: getCurrentPath(),
    timestamp: new Date().toISOString(),
  });
  // 外部统计后端（如已配置 Plausible）
  if (window.plausible) {
    window.plausible(eventName, { props });
  }
}

/**
 * 追踪页面浏览（用于 SPA 路由切换），同时记录 page_view 漏斗事件
 */
export function trackPageview(path) {
  if (typeof window === 'undefined') return;
  trackEvent(FUNNEL_EVENTS.PAGE_VIEW, { path: path || getCurrentPath() });
  if (window.plausible) {
    window.plausible('pageview');
  }
}

// 三步漏斗事件常量（来访 / 用工具 / 拿到结果）
export const FUNNEL_EVENTS = {
  PAGE_VIEW: 'page_view', // 页面访问，props: { path }
  TOOL_USE: 'tool_use', // 主要操作，props: { action: 'loop_start' | 'audio_upload' | ... }
  TOOL_RESULT: 'tool_result', // 成功结果，props: { result: 'playback_success' | 'export_success' | ... }
};

// 三步漏斗事件的 action / result 取值常量
export const FUNNEL_ACTIONS = {
  LOOP_START: 'loop_start',
  AUDIO_UPLOAD: 'audio_upload',
};

export const FUNNEL_RESULTS = {
  PLAYBACK_SUCCESS: 'playback_success',
  EXPORT_SUCCESS: 'export_success',
};

/**
 * 读取站内留存的事件（可用于读取漏斗数据）
 * @param {string} [eventName] - 可选，仅返回指定名称的事件
 * @returns {Array<{name: string, props: Object, path: string, timestamp: string}>}
 */
export function getRecordedEvents(eventName) {
  const events = readStoredEvents();
  if (!eventName) return events;
  return events.filter((e) => e && e.name === eventName);
}

/**
 * 清空站内留存的事件
 */
export function clearRecordedEvents() {
  memoryQueue.length = 0;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 忽略清理失败
  }
}

// 预定义的事件名称常量
export const EVENTS = {
  FILE_UPLOAD: 'file_upload',
  PLAY_CLICK: 'play_click',
  PAUSE_CLICK: 'pause_click',
  LOOP_SET_START: 'loop_set_start',
  LOOP_SET_END: 'loop_set_end',
  LOOP_RESET: 'loop_reset',
  SPEED_CHANGE: 'speed_change',
  LOOP_COUNT_CHANGE: 'loop_count_change',
  FAQ_TOGGLE: 'faq_toggle',
  NAV_CLICK: 'nav_click',
  FILE_DROP: 'file_drop',
  REPLAY_SEGMENT: 'replay_segment',
  VIDEO_FRAME_STEP: 'video_frame_step',
  VIDEO_QUICK_LOOP: 'video_quick_loop',
};
