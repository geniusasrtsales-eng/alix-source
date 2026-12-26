import { registerModeration } from "./alix-moderation.mjs";
import { matchesUploadHeader, scanUpload, scanUploadError, uploadHeader, uploadMime } from "./alix-upload-policy.mjs";
import { registerSupport } from "./alix-support.mjs";
import { pushEndpoint, pushKeys, sendWebPush } from "./alix-web-push.mjs";

var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// ../node_modules/unenv/dist/runtime/_internal/utils.mjs
// @__NO_SIDE_EFFECTS__
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
__name(createNotImplementedError, "createNotImplementedError");
// @__NO_SIDE_EFFECTS__
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name(() => {
    throw /* @__PURE__ */ createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
__name(notImplemented, "notImplemented");
// @__NO_SIDE_EFFECTS__
function notImplementedClass(name) {
  return class {
    __unenv__ = true;
    constructor() {
      throw new Error(`[unenv] ${name} is not implemented yet!`);
    }
  };
}
__name(notImplementedClass, "notImplementedClass");

// ../node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs
var _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
var _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
var nodeTiming = {
  name: "node",
  entryType: "node",
  startTime: 0,
  duration: 0,
  nodeStart: 0,
  v8Start: 0,
  bootstrapComplete: 0,
  environment: 0,
  loopStart: 0,
  loopExit: 0,
  idleTime: 0,
  uvMetricsInfo: {
    loopCount: 0,
    events: 0,
    eventsWaiting: 0
  },
  detail: void 0,
  toJSON() {
    return this;
  }
};
var PerformanceEntry = class {
  static {
    __name(this, "PerformanceEntry");
  }
  __unenv__ = true;
  detail;
  entryType = "event";
  name;
  startTime;
  constructor(name, options) {
    this.name = name;
    this.startTime = options?.startTime || _performanceNow();
    this.detail = options?.detail;
  }
  get duration() {
    return _performanceNow() - this.startTime;
  }
  toJSON() {
    return {
      name: this.name,
      entryType: this.entryType,
      startTime: this.startTime,
      duration: this.duration,
      detail: this.detail
    };
  }
};
var PerformanceMark = class PerformanceMark2 extends PerformanceEntry {
  static {
    __name(this, "PerformanceMark");
  }
  entryType = "mark";
  constructor() {
    super(...arguments);
  }
  get duration() {
    return 0;
  }
};
var PerformanceMeasure = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceMeasure");
  }
  entryType = "measure";
};
var PerformanceResourceTiming = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceResourceTiming");
  }
  entryType = "resource";
  serverTiming = [];
  connectEnd = 0;
  connectStart = 0;
  decodedBodySize = 0;
  domainLookupEnd = 0;
  domainLookupStart = 0;
  encodedBodySize = 0;
  fetchStart = 0;
  initiatorType = "";
  name = "";
  nextHopProtocol = "";
  redirectEnd = 0;
  redirectStart = 0;
  requestStart = 0;
  responseEnd = 0;
  responseStart = 0;
  secureConnectionStart = 0;
  startTime = 0;
  transferSize = 0;
  workerStart = 0;
  responseStatus = 0;
};
var PerformanceObserverEntryList = class {
  static {
    __name(this, "PerformanceObserverEntryList");
  }
  __unenv__ = true;
  getEntries() {
    return [];
  }
  getEntriesByName(_name, _type) {
    return [];
  }
  getEntriesByType(type) {
    return [];
  }
};
var Performance = class {
  static {
    __name(this, "Performance");
  }
  __unenv__ = true;
  timeOrigin = _timeOrigin;
  eventCounts = /* @__PURE__ */ new Map();
  _entries = [];
  _resourceTimingBufferSize = 0;
  navigation = void 0;
  timing = void 0;
  timerify(_fn, _options) {
    throw createNotImplementedError("Performance.timerify");
  }
  get nodeTiming() {
    return nodeTiming;
  }
  eventLoopUtilization() {
    return {};
  }
  markResourceTiming() {
    return new PerformanceResourceTiming("");
  }
  onresourcetimingbufferfull = null;
  now() {
    if (this.timeOrigin === _timeOrigin) {
      return _performanceNow();
    }
    return Date.now() - this.timeOrigin;
  }
  clearMarks(markName) {
    this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
  }
  clearMeasures(measureName) {
    this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
  }
  clearResourceTimings() {
    this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
  }
  getEntries() {
    return this._entries;
  }
  getEntriesByName(name, type) {
    return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
  }
  getEntriesByType(type) {
    return this._entries.filter((e) => e.entryType === type);
  }
  mark(name, options) {
    const entry = new PerformanceMark(name, options);
    this._entries.push(entry);
    return entry;
  }
  measure(measureName, startOrMeasureOptions, endMark) {
    let start;
    let end;
    if (typeof startOrMeasureOptions === "string") {
      start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
      end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
    } else {
      start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
      end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
    }
    const entry = new PerformanceMeasure(measureName, {
      startTime: start,
      detail: {
        start,
        end
      }
    });
    this._entries.push(entry);
    return entry;
  }
  setResourceTimingBufferSize(maxSize) {
    this._resourceTimingBufferSize = maxSize;
  }
  addEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.addEventListener");
  }
  removeEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.removeEventListener");
  }
  dispatchEvent(event) {
    throw createNotImplementedError("Performance.dispatchEvent");
  }
  toJSON() {
    return this;
  }
};
var PerformanceObserver = class {
  static {
    __name(this, "PerformanceObserver");
  }
  __unenv__ = true;
  static supportedEntryTypes = [];
  _callback = null;
  constructor(callback) {
    this._callback = callback;
  }
  takeRecords() {
    return [];
  }
  disconnect() {
    throw createNotImplementedError("PerformanceObserver.disconnect");
  }
  observe(options) {
    throw createNotImplementedError("PerformanceObserver.observe");
  }
  bind(fn) {
    return fn;
  }
  runInAsyncScope(fn, thisArg, ...args) {
    return fn.call(thisArg, ...args);
  }
  asyncId() {
    return 0;
  }
  triggerAsyncId() {
    return 0;
  }
  emitDestroy() {
    return this;
  }
};
var performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();

// ../node_modules/wrangler/node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs
if (!("__unenv__" in performance)) {
  const proto = Performance.prototype;
  for (const key of Object.getOwnPropertyNames(proto)) {
    if (key !== "constructor" && !(key in performance)) {
      const desc3 = Object.getOwnPropertyDescriptor(proto, key);
      if (desc3) {
        Object.defineProperty(performance, key, desc3);
      }
    }
  }
}
globalThis.performance = performance;
globalThis.Performance = Performance;
globalThis.PerformanceEntry = PerformanceEntry;
globalThis.PerformanceMark = PerformanceMark;
globalThis.PerformanceMeasure = PerformanceMeasure;
globalThis.PerformanceObserver = PerformanceObserver;
globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
globalThis.PerformanceResourceTiming = PerformanceResourceTiming;

// ../node_modules/unenv/dist/runtime/node/console.mjs
import { Writable } from "node:stream";

// ../node_modules/unenv/dist/runtime/mock/noop.mjs
var noop_default = Object.assign(() => {
}, { __unenv__: true });

// ../node_modules/unenv/dist/runtime/node/console.mjs
var _console = globalThis.console;
var _ignoreErrors = true;
var _stderr = new Writable();
var _stdout = new Writable();
var log = _console?.log ?? noop_default;
var info = _console?.info ?? log;
var trace = _console?.trace ?? info;
var debug = _console?.debug ?? log;
var table = _console?.table ?? log;
var error = _console?.error ?? log;
var warn = _console?.warn ?? error;
var createTask = _console?.createTask ?? /* @__PURE__ */ notImplemented("console.createTask");
var clear = _console?.clear ?? noop_default;
var count = _console?.count ?? noop_default;
var countReset = _console?.countReset ?? noop_default;
var dir = _console?.dir ?? noop_default;
var dirxml = _console?.dirxml ?? noop_default;
var group = _console?.group ?? noop_default;
var groupEnd = _console?.groupEnd ?? noop_default;
var groupCollapsed = _console?.groupCollapsed ?? noop_default;
var profile = _console?.profile ?? noop_default;
var profileEnd = _console?.profileEnd ?? noop_default;
var time = _console?.time ?? noop_default;
var timeEnd = _console?.timeEnd ?? noop_default;
var timeLog = _console?.timeLog ?? noop_default;
var timeStamp = _console?.timeStamp ?? noop_default;
var Console = _console?.Console ?? /* @__PURE__ */ notImplementedClass("console.Console");
var _times = /* @__PURE__ */ new Map();
var _stdoutErrorHandler = noop_default;
var _stderrErrorHandler = noop_default;

// ../node_modules/wrangler/node_modules/@cloudflare/unenv-preset/dist/runtime/node/console.mjs
var workerdConsole = globalThis["console"];
var {
  assert,
  clear: clear2,
  // @ts-expect-error undocumented public API
  context,
  count: count2,
  countReset: countReset2,
  // @ts-expect-error undocumented public API
  createTask: createTask2,
  debug: debug2,
  dir: dir2,
  dirxml: dirxml2,
  error: error2,
  group: group2,
  groupCollapsed: groupCollapsed2,
  groupEnd: groupEnd2,
  info: info2,
  log: log2,
  profile: profile2,
  profileEnd: profileEnd2,
  table: table2,
  time: time2,
  timeEnd: timeEnd2,
  timeLog: timeLog2,
  timeStamp: timeStamp2,
  trace: trace2,
  warn: warn2
} = workerdConsole;
Object.assign(workerdConsole, {
  Console,
  _ignoreErrors,
  _stderr,
  _stderrErrorHandler,
  _stdout,
  _stdoutErrorHandler,
  _times
});
var console_default = workerdConsole;

// ../node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-console
globalThis.console = console_default;

// ../node_modules/unenv/dist/runtime/node/internal/process/hrtime.mjs
var hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name(function hrtime2(startTime) {
  const now2 = Date.now();
  const seconds = Math.trunc(now2 / 1e3);
  const nanos = now2 % 1e3 * 1e6;
  if (startTime) {
    let diffSeconds = seconds - startTime[0];
    let diffNanos = nanos - startTime[0];
    if (diffNanos < 0) {
      diffSeconds = diffSeconds - 1;
      diffNanos = 1e9 + diffNanos;
    }
    return [diffSeconds, diffNanos];
  }
  return [seconds, nanos];
}, "hrtime"), { bigint: /* @__PURE__ */ __name(function bigint() {
  return BigInt(Date.now() * 1e6);
}, "bigint") });

// ../node_modules/unenv/dist/runtime/node/internal/process/process.mjs
import { EventEmitter } from "node:events";

// ../node_modules/unenv/dist/runtime/node/internal/tty/read-stream.mjs
var ReadStream = class {
  static {
    __name(this, "ReadStream");
  }
  fd;
  isRaw = false;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  setRawMode(mode) {
    this.isRaw = mode;
    return this;
  }
};

// ../node_modules/unenv/dist/runtime/node/internal/tty/write-stream.mjs
var WriteStream = class {
  static {
    __name(this, "WriteStream");
  }
  fd;
  columns = 80;
  rows = 24;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  clearLine(dir3, callback) {
    callback && callback();
    return false;
  }
  clearScreenDown(callback) {
    callback && callback();
    return false;
  }
  cursorTo(x, y, callback) {
    callback && typeof callback === "function" && callback();
    return false;
  }
  moveCursor(dx, dy, callback) {
    callback && callback();
    return false;
  }
  getColorDepth(env2) {
    return 1;
  }
  hasColors(count3, env2) {
    return false;
  }
  getWindowSize() {
    return [this.columns, this.rows];
  }
  write(str, encoding, cb) {
    if (str instanceof Uint8Array) {
      str = new TextDecoder().decode(str);
    }
    try {
      console.log(str);
    } catch {
    }
    cb && typeof cb === "function" && cb();
    return false;
  }
};

// ../node_modules/unenv/dist/runtime/node/internal/process/node-version.mjs
var NODE_VERSION = "22.14.0";

// ../node_modules/unenv/dist/runtime/node/internal/process/process.mjs
var Process = class _Process extends EventEmitter {
  static {
    __name(this, "Process");
  }
  env;
  hrtime;
  nextTick;
  constructor(impl) {
    super();
    this.env = impl.env;
    this.hrtime = impl.hrtime;
    this.nextTick = impl.nextTick;
    for (const prop of [...Object.getOwnPropertyNames(_Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
      const value = this[prop];
      if (typeof value === "function") {
        this[prop] = value.bind(this);
      }
    }
  }
  // --- event emitter ---
  emitWarning(warning, type, code) {
    console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
  }
  emit(...args) {
    return super.emit(...args);
  }
  listeners(eventName) {
    return super.listeners(eventName);
  }
  // --- stdio (lazy initializers) ---
  #stdin;
  #stdout;
  #stderr;
  get stdin() {
    return this.#stdin ??= new ReadStream(0);
  }
  get stdout() {
    return this.#stdout ??= new WriteStream(1);
  }
  get stderr() {
    return this.#stderr ??= new WriteStream(2);
  }
  // --- cwd ---
  #cwd = "/";
  chdir(cwd2) {
    this.#cwd = cwd2;
  }
  cwd() {
    return this.#cwd;
  }
  // --- dummy props and getters ---
  arch = "";
  platform = "";
  argv = [];
  argv0 = "";
  execArgv = [];
  execPath = "";
  title = "";
  pid = 200;
  ppid = 100;
  get version() {
    return `v${NODE_VERSION}`;
  }
  get versions() {
    return { node: NODE_VERSION };
  }
  get allowedNodeEnvironmentFlags() {
    return /* @__PURE__ */ new Set();
  }
  get sourceMapsEnabled() {
    return false;
  }
  get debugPort() {
    return 0;
  }
  get throwDeprecation() {
    return false;
  }
  get traceDeprecation() {
    return false;
  }
  get features() {
    return {};
  }
  get release() {
    return {};
  }
  get connected() {
    return false;
  }
  get config() {
    return {};
  }
  get moduleLoadList() {
    return [];
  }
  constrainedMemory() {
    return 0;
  }
  availableMemory() {
    return 0;
  }
  uptime() {
    return 0;
  }
  resourceUsage() {
    return {};
  }
  // --- noop methods ---
  ref() {
  }
  unref() {
  }
  // --- unimplemented methods ---
  umask() {
    throw createNotImplementedError("process.umask");
  }
  getBuiltinModule() {
    return void 0;
  }
  getActiveResourcesInfo() {
    throw createNotImplementedError("process.getActiveResourcesInfo");
  }
  exit() {
    throw createNotImplementedError("process.exit");
  }
  reallyExit() {
    throw createNotImplementedError("process.reallyExit");
  }
  kill() {
    throw createNotImplementedError("process.kill");
  }
  abort() {
    throw createNotImplementedError("process.abort");
  }
  dlopen() {
    throw createNotImplementedError("process.dlopen");
  }
  setSourceMapsEnabled() {
    throw createNotImplementedError("process.setSourceMapsEnabled");
  }
  loadEnvFile() {
    throw createNotImplementedError("process.loadEnvFile");
  }
  disconnect() {
    throw createNotImplementedError("process.disconnect");
  }
  cpuUsage() {
    throw createNotImplementedError("process.cpuUsage");
  }
  setUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
  }
  hasUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
  }
  initgroups() {
    throw createNotImplementedError("process.initgroups");
  }
  openStdin() {
    throw createNotImplementedError("process.openStdin");
  }
  assert() {
    throw createNotImplementedError("process.assert");
  }
  binding() {
    throw createNotImplementedError("process.binding");
  }
  // --- attached interfaces ---
  permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
  report = {
    directory: "",
    filename: "",
    signal: "SIGUSR2",
    compact: false,
    reportOnFatalError: false,
    reportOnSignal: false,
    reportOnUncaughtException: false,
    getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
    writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
  };
  finalization = {
    register: /* @__PURE__ */ notImplemented("process.finalization.register"),
    unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
    registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
  };
  memoryUsage = Object.assign(() => ({
    arrayBuffers: 0,
    rss: 0,
    external: 0,
    heapTotal: 0,
    heapUsed: 0
  }), { rss: /* @__PURE__ */ __name(() => 0, "rss") });
  // --- undefined props ---
  mainModule = void 0;
  domain = void 0;
  // optional
  send = void 0;
  exitCode = void 0;
  channel = void 0;
  getegid = void 0;
  geteuid = void 0;
  getgid = void 0;
  getgroups = void 0;
  getuid = void 0;
  setegid = void 0;
  seteuid = void 0;
  setgid = void 0;
  setgroups = void 0;
  setuid = void 0;
  // internals
  _events = void 0;
  _eventsCount = void 0;
  _exiting = void 0;
  _maxListeners = void 0;
  _debugEnd = void 0;
  _debugProcess = void 0;
  _fatalException = void 0;
  _getActiveHandles = void 0;
  _getActiveRequests = void 0;
  _kill = void 0;
  _preload_modules = void 0;
  _rawDebug = void 0;
  _startProfilerIdleNotifier = void 0;
  _stopProfilerIdleNotifier = void 0;
  _tickCallback = void 0;
  _disconnect = void 0;
  _handleQueue = void 0;
  _pendingMessage = void 0;
  _channel = void 0;
  _send = void 0;
  _linkedBinding = void 0;
};

// ../node_modules/wrangler/node_modules/@cloudflare/unenv-preset/dist/runtime/node/process.mjs
var globalProcess = globalThis["process"];
var getBuiltinModule = globalProcess.getBuiltinModule;
var workerdProcess = getBuiltinModule("node:process");
var unenvProcess = new Process({
  env: globalProcess.env,
  hrtime,
  // `nextTick` is available from workerd process v1
  nextTick: workerdProcess.nextTick
});
var { exit, features, platform } = workerdProcess;
var {
  _channel,
  _debugEnd,
  _debugProcess,
  _disconnect,
  _events,
  _eventsCount,
  _exiting,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _handleQueue,
  _kill,
  _linkedBinding,
  _maxListeners,
  _pendingMessage,
  _preload_modules,
  _rawDebug,
  _send,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  arch,
  argv,
  argv0,
  assert: assert2,
  availableMemory,
  binding,
  channel,
  chdir,
  config,
  connected,
  constrainedMemory,
  cpuUsage,
  cwd,
  debugPort,
  disconnect,
  dlopen,
  domain,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exitCode,
  finalization,
  getActiveResourcesInfo,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getMaxListeners,
  getuid,
  hasUncaughtExceptionCaptureCallback,
  hrtime: hrtime3,
  initgroups,
  kill,
  listenerCount,
  listeners,
  loadEnvFile,
  mainModule,
  memoryUsage,
  moduleLoadList,
  nextTick,
  off,
  on,
  once,
  openStdin,
  permission,
  pid,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  reallyExit,
  ref,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  send,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setMaxListeners,
  setSourceMapsEnabled,
  setuid,
  setUncaughtExceptionCaptureCallback,
  sourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  throwDeprecation,
  title,
  traceDeprecation,
  umask,
  unref,
  uptime,
  version,
  versions
} = unenvProcess;
var _process = {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exit,
  finalization,
  features,
  getBuiltinModule,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  nextTick,
  on,
  off,
  once,
  pid,
  platform,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  // @ts-expect-error old API
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
};
var process_default = _process;

// ../node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-process
globalThis.process = process_default;

// ../node_modules/hono/dist/http-exception.js
var HTTPException = class extends Error {
  static {
    __name(this, "HTTPException");
  }
  res;
  status;
  /**
  * Creates an instance of `HTTPException`.
  * @param status - HTTP status code for the exception. Defaults to 500.
  * @param options - Additional options for the exception.
  */
  constructor(status = 500, options) {
    super(options?.message, { cause: options?.cause });
    this.res = options?.res;
    this.status = status;
  }
  /**
  * Returns the response object associated with the exception.
  * If a response object is not provided, a new response is created with the error message and status code.
  * @returns The response object.
  */
  getResponse() {
    if (this.res) return new Response(this.res.body, {
      status: this.status,
      headers: this.res.headers
    });
    return new Response(this.message, { status: this.status });
  }
};

// ../node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();

// ../node_modules/hono/dist/utils/buffer.js
var bufferToFormData = /* @__PURE__ */ __name((arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
}, "bufferToFormData");

// ../node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = /* @__PURE__ */ __name((request) => "headers" in request, "isRawRequest");
var parseBody = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
    all,
    dot
  });
  return {};
}, "parseBody");
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData) return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request)) request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData) return convertFormDataToBodyData(formData, options);
  return {};
}
__name(parseFormData, "parseFormData");
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]"))) form[key] = value;
    else handleParsingAllValues(form, key, value);
  });
  if (options.dot) Object.entries(form).forEach(([key, value]) => {
    if (key.includes(".")) {
      handleParsingNestedValues(form, key, value, nestingState);
      delete form[key];
    }
  });
  return form;
}
__name(convertFormDataToBodyData, "convertFormDataToBodyData");
var handleParsingAllValues = /* @__PURE__ */ __name((form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) form[key].push(value);
    else form[key] = [form[key], value];
  } else if (!key.endsWith("[]")) form[key] = value;
  else form[key] = [value];
}, "handleParsingAllValues");
var handleParsingNestedValues = /* @__PURE__ */ __name((form, key, value, state) => {
  if (/(?:^|\.)__proto__\./.test(key)) return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33) throwNestingLimitExceeded();
  keys.forEach((key2, index2) => {
    if (index2 === keys.length - 1) nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS) throwNestingLimitExceeded();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");
var throwNestingLimitExceeded = /* @__PURE__ */ __name(() => {
  throw new Error("Nesting limit exceeded");
}, "throwNestingLimitExceeded");

// ../node_modules/hono/dist/utils/url.js
var splitPath = /* @__PURE__ */ __name((path) => {
  const paths = path.split("/");
  if (paths[0] === "") paths.shift();
  return paths;
}, "splitPath");
var splitRoutingPath = /* @__PURE__ */ __name((routePath) => {
  const { groups, path } = extractGroupsFromPath(routePath);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, "splitRoutingPath");
var extractGroupsFromPath = /* @__PURE__ */ __name((path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match2, index2) => {
    const mark = `@${index2}`;
    groups.push([mark, match2]);
    return mark;
  });
  return {
    groups,
    path
  };
}, "extractGroupsFromPath");
var replaceGroupMarks = /* @__PURE__ */ __name((paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
      paths[j] = paths[j].replace(mark, groups[i][1]);
      break;
    }
  }
  return paths;
}, "replaceGroupMarks");
var patternCache = {};
var getPattern = /* @__PURE__ */ __name((label, next) => {
  if (label === "*") return "*";
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2]) patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
        cacheKey,
        match2[1],
        new RegExp(`^${match2[2]}(?=/${next})`)
      ] : [
        label,
        match2[1],
        new RegExp(`^${match2[2]}$`)
      ];
      else patternCache[cacheKey] = [
        label,
        match2[1],
        true
      ];
    }
    return patternCache[cacheKey];
  }
  return null;
}, "getPattern");
var tryDecode = /* @__PURE__ */ __name((str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
}, "tryDecode");
var tryDecodeURI = /* @__PURE__ */ __name((str) => tryDecode(str, decodeURI), "tryDecodeURI");
var getPath = /* @__PURE__ */ __name((request) => {
  const url = request.url;
  const start = url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      return tryDecodeURI(path.includes("%25") ? path.replace(/%25/g, "%2525") : path);
    } else if (charCode === 63 || charCode === 35) break;
  }
  return url.slice(start, i);
}, "getPath");
var getPathNoStrict = /* @__PURE__ */ __name((request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, "getPathNoStrict");
var stripPathPrefix = /* @__PURE__ */ __name((rawPath, decodedPath, prefixLength) => {
  if (rawPath.at(-1) === "/" && decodedPath.at(-1) !== "/") rawPath = rawPath.slice(0, -1);
  let index2 = 0;
  for (let i = decodedPath.indexOf("/"); i !== -1 && i < prefixLength; i = decodedPath.indexOf("/", i + 1)) {
    index2 = rawPath.indexOf("/", index2 + 1);
    if (index2 === -1) return "/";
  }
  return rawPath.slice(index2) || "/";
}, "stripPathPrefix");
var mergePath = /* @__PURE__ */ __name((base, sub, ...rest) => {
  if (rest.length) sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, "mergePath");
var checkOptionalParameter = /* @__PURE__ */ __name((path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (results.length === 0 && basePath === "") results.push("/");
        else results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, "checkOptionalParameter");
var tryDecodeURIComponent = /* @__PURE__ */ __name((str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str, "tryDecodeURIComponent");
var _decodeURI = /* @__PURE__ */ __name((value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
}, "_decodeURI");
var _getQueryParam = /* @__PURE__ */ __name((url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1) url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && !/[%+&=]/.test(key)) {
    const queryIndex = url.indexOf("?", 8);
    let keyIndex2 = queryIndex;
    if (keyIndex2 === -1) return;
    if (!url.startsWith(key, keyIndex2 + 1)) keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex2 > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex2))) break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex2 + key.length + 2;
          const endIndex = url.indexOf("&", valueIndex);
          return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
        }
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded) name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "") continue;
    let value;
    if (valueIndex === -1) value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
      results[name].push(value);
    } else results[name] ??= value;
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam = _getQueryParam;
var getQueryParams = /* @__PURE__ */ __name((url, key) => {
  return _getQueryParam(url, key, true);
}, "getQueryParams");
var decodeURIComponent_ = decodeURIComponent;

// ../node_modules/hono/dist/request.js
var HonoRequest = class {
  static {
    __name(this, "HonoRequest");
  }
  /**
  * `.raw` can get the raw Request object.
  *
  * @see {@link https://hono.dev/docs/api/request#raw}
  *
  * @example
  * ```ts
  * // For Cloudflare Workers
  * app.post('/', async (c) => {
  *   const metadata = c.req.raw.cf?.hostMetadata?
  *   ...
  * })
  * ```
  */
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
  * `.path` can get the pathname of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#path}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const pathname = c.req.path // `/about/me`
  * })
  * ```
  */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) decoded[key] = tryDecodeURIComponent(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody(this, options);
  }
  #cachedBody = /* @__PURE__ */ __name((key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) return cachedBody;
    for (const anyCachedKey in bodyCache) return bodyCache[anyCachedKey].then((body) => {
      if (anyCachedKey === "json") body = JSON.stringify(body);
      const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
      return new Response(body, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
    });
    return bodyCache[key] = raw2[key]();
  }, "#cachedBody");
  /**
  * `.json()` can parse Request body of type `application/json`
  *
  * @see {@link https://hono.dev/docs/api/request#json}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.json()
  * })
  * ```
  */
  json() {
    return this.#cachedBody("text").then((text2) => JSON.parse(text2));
  }
  /**
  * `.text()` can parse Request body of type `text/plain`
  *
  * @see {@link https://hono.dev/docs/api/request#text}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.text()
  * })
  * ```
  */
  text() {
    return this.#cachedBody("text");
  }
  /**
  * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
  *
  * @see {@link https://hono.dev/docs/api/request#arraybuffer}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.arrayBuffer()
  * })
  * ```
  */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
  * `.bytes()` parses the request body as a `Uint8Array`.
  *
  * @see {@link https://hono.dev/docs/api/request#bytes}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.bytes()
  * })
  * ```
  */
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  /**
  * Parses the request body as a `Blob`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.blob();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#blob
  */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
  * Parses the request body as `FormData`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.formData();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#formdata
  */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
  * Adds validated data to the request.
  *
  * @param target - The target of the validation.
  * @param data - The validated data to add.
  */
  addValidatedData(target, data) {
    (this.#validatedData ??= {})[target] = data;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  /**
  * `.url` can get the request url strings.
  *
  * @see {@link https://hono.dev/docs/api/request#url}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const url = c.req.url // `http://localhost:8787/about/me`
  *   ...
  * })
  * ```
  */
  get url() {
    return this.raw.url;
  }
  /**
  * `.method` can get the method name of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#method}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const method = c.req.method // `GET`
  * })
  * ```
  */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  /**
  * `.matchedRoutes` can return a matched route in the handler
  *
  * @deprecated
  *
  * Use matchedRoutes helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#matchedroutes}
  *
  * @example
  * ```ts
  * app.use('*', async function logger(c, next) {
  *   await next()
  *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
  *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
  *     console.log(
  *       method,
  *       ' ',
  *       path,
  *       ' '.repeat(Math.max(10 - path.length, 0)),
  *       name,
  *       i === c.req.routeIndex ? '<- respond from here' : ''
  *     )
  *   })
  * })
  * ```
  */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
  * `.routePath` can retrieve the path registered within the handler
  *
  * @deprecated
  *
  * Use routePath helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#routepath}
  *
  * @example
  * ```ts
  * app.get('/posts/:id', (c) => {
  *   return c.json({ path: c.req.routePath })
  * })
  * ```
  */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
};

// ../node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = /* @__PURE__ */ __name((value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, "raw");
var resolveCallback = /* @__PURE__ */ __name(async (str, phase, preserveCallbacks, context2, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) str = str.toString();
    if (str instanceof Promise) str = await str;
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) return Promise.resolve(str);
  if (buffer) buffer[0] += str;
  else buffer = [str];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context: context2
  }))).then((res) => Promise.all(res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context2, buffer))).then(() => buffer[0]));
  if (preserveCallbacks) return raw(await resStr, callbacks);
  else return resStr;
}, "resolveCallback");

// ../node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = /* @__PURE__ */ __name((contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, "setDefaultContentType");
var createResponseInstance = /* @__PURE__ */ __name((body, init) => new Response(body, init), "createResponseInstance");
var Context = class {
  static {
    __name(this, "Context");
  }
  #rawRequest;
  #req;
  /**
  * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
  *
  * @see {@link https://hono.dev/docs/api/context#env}
  *
  * @example
  * ```ts
  * // Environment object for Cloudflare Workers
  * app.get('*', async c => {
  *   const counter = c.env.COUNTER
  * })
  * ```
  */
  env = {};
  #var;
  finalized = false;
  /**
  * `.error` can get the error object from the middleware if the Handler throws an error.
  *
  * @see {@link https://hono.dev/docs/api/context#error}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   await next()
  *   if (c.error) {
  *     // do something...
  *   }
  * })
  * ```
  */
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  /**
  * Creates an instance of the Context class.
  *
  * @param req - The Request object.
  * @param options - Optional configuration options for the context.
  */
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  /**
  * `.req` is the instance of {@link HonoRequest}.
  */
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#event}
  * The FetchEvent associated with the current request.
  *
  * @throws Will throw an error if the context does not have a FetchEvent.
  */
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no FetchEvent");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#executionctx}
  * The ExecutionContext associated with the current request.
  *
  * @throws Will throw an error if the context does not have an ExecutionContext.
  */
  get executionCtx() {
    if (this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no ExecutionContext");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#res}
  * The Response object for the current request.
  */
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
  }
  /**
  * Sets the Response object for the current request.
  *
  * @param _res - The Response object to set.
  */
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) _res.headers.append("set-cookie", cookie);
        } else _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
  * `.render()` can create a response within a layout.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   return c.render('Hello!')
  * })
  * ```
  */
  render = /* @__PURE__ */ __name((...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  }, "render");
  /**
  * Sets the layout for the response.
  *
  * @param layout - The layout to set.
  * @returns The layout function.
  */
  setLayout = /* @__PURE__ */ __name((layout) => this.#layout = layout, "setLayout");
  /**
  * Gets the current layout for the response.
  *
  * @returns The current layout function.
  */
  getLayout = /* @__PURE__ */ __name(() => this.#layout, "getLayout");
  /**
  * `.setRenderer()` can set the layout in the custom middleware.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```tsx
  * app.use('*', async (c, next) => {
  *   c.setRenderer((content) => {
  *     return c.html(
  *       <html>
  *         <body>
  *           <p>{content}</p>
  *         </body>
  *       </html>
  *     )
  *   })
  *   await next()
  * })
  * ```
  */
  setRenderer = /* @__PURE__ */ __name((renderer) => {
    this.#renderer = renderer;
  }, "setRenderer");
  /**
  * `.header()` can set headers.
  *
  * @see {@link https://hono.dev/docs/api/context#header}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *
  *   // Append multiple headers using the append option (e.g. Vary)
  *   c.header('Vary', 'Accept-Encoding', { append: true })
  *   c.header('Vary', 'User-Agent', { append: true })
  *
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  header = /* @__PURE__ */ __name((name, value, options) => {
    if (this.finalized && !this.#res.bodyUsed) this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) headers.delete(name);
    else if (options?.append) headers.append(name, value);
    else headers.set(name, value);
  }, "header");
  status = /* @__PURE__ */ __name((status) => {
    this.#status = status;
  }, "status");
  /**
  * `.set()` can set the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   c.set('message', 'Hono is hot!!')
  *   await next()
  * })
  * ```
  */
  set = /* @__PURE__ */ __name((key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  }, "set");
  /**
  * `.get()` can use the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   const message = c.get('message')
  *   return c.text(`The message is "${message}"`)
  * })
  * ```
  */
  get = /* @__PURE__ */ __name((key) => {
    return this.#var ? this.#var.get(key) : void 0;
  }, "get");
  /**
  * `.var` can access the value of a variable.
  *
  * @see {@link https://hono.dev/docs/api/context#var}
  *
  * @example
  * ```ts
  * const result = c.var.client.oneMethod()
  * ```
  */
  get var() {
    if (!this.#var) return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers();
      for (const [key, value] of new Headers(arg.headers)) if (key === "set-cookie") responseHeaders.append(key, value);
      else responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count3 = 0;
        for (const k in headers) if (++count3 > 1 || typeof headers[k] !== "string") {
          responseHeaders = new Headers();
          break;
        }
      }
      if (responseHeaders) for (const k in headers) {
        const v = headers[k];
        if (typeof v === "string") responseHeaders.set(k, v);
        else {
          responseHeaders.delete(k);
          for (const v2 of v) responseHeaders.append(k, v2);
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  newResponse = /* @__PURE__ */ __name((...args) => this.#newResponse(...args), "newResponse");
  /**
  * `.body()` can return the HTTP response.
  * You can set headers with `.header()` and set HTTP status code with `.status`.
  * This can also be set in `.text()`, `.json()` and so on.
  *
  * @see {@link https://hono.dev/docs/api/context#body}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *   // Set HTTP status code
  *   c.status(201)
  *
  *   // Return the response body
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  body = /* @__PURE__ */ __name((data, arg, headers) => this.#newResponse(data, arg, headers), "body");
  /**
  * `.text()` can render text as `Content-Type:text/plain`.
  *
  * @see {@link https://hono.dev/docs/api/context#text}
  *
  * @example
  * ```ts
  * app.get('/say', (c) => {
  *   return c.text('Hello!')
  * })
  * ```
  */
  text = /* @__PURE__ */ __name((text2, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text2) : this.#newResponse(text2, arg, setDefaultContentType(TEXT_PLAIN, headers));
  }, "text");
  /**
  * `.json()` can render JSON as `Content-Type:application/json`.
  *
  * @see {@link https://hono.dev/docs/api/context#json}
  *
  * @example
  * ```ts
  * app.get('/api', (c) => {
  *   return c.json({ message: 'Hello!' })
  * })
  * ```
  */
  json = /* @__PURE__ */ __name((object, arg, headers) => {
    return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
  }, "json");
  html = /* @__PURE__ */ __name((html, arg, headers) => {
    const res = /* @__PURE__ */ __name((html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers)), "res");
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  }, "html");
  /**
  * `.redirect()` can Redirect, default status code is 302.
  *
  * @see {@link https://hono.dev/docs/api/context#redirect}
  *
  * @example
  * ```ts
  * app.get('/redirect', (c) => {
  *   return c.redirect('/')
  * })
  * app.get('/redirect-permanently', (c) => {
  *   return c.redirect('/', 301)
  * })
  * ```
  */
  redirect = /* @__PURE__ */ __name((location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  }, "redirect");
  /**
  * `.notFound()` can return the Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/context#notfound}
  *
  * @example
  * ```ts
  * app.get('/notfound', (c) => {
  *   return c.notFound()
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name(() => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  }, "notFound");
};

// ../node_modules/hono/dist/compose.js
var compose = /* @__PURE__ */ __name((middleware, onError, onNotFound) => {
  return (context2, next) => {
    let index2 = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index2) throw new Error("next() called multiple times");
      index2 = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context2.req.routeIndex = i;
      } else handler = i === middleware.length && next || void 0;
      if (handler) try {
        res = await handler(context2, () => dispatch(i + 1));
      } catch (err) {
        if (err instanceof Error && onError) {
          context2.error = err;
          res = await onError(err, context2);
          isError = true;
        } else throw err;
      }
      else if (context2.finalized === false && onNotFound) res = await onNotFound(context2);
      if (res && (context2.finalized === false || isError)) context2.res = res;
      return context2;
    }
    __name(dispatch, "dispatch");
  };
}, "compose");

// ../node_modules/hono/dist/router.js
var METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "options",
  "patch",
  "query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
  static {
    __name(this, "UnsupportedPathError");
  }
};

// ../node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// ../node_modules/hono/dist/utils/mount.js
var getPathPrefixLength = /* @__PURE__ */ __name((c, pathPrefix, routePath) => {
  if (!/[:*]/.test(pathPrefix)) return pathPrefix.length;
  const path = c.req.path;
  const matchResult = c.req[GET_MATCH_RESULT];
  const paramNames = /* @__PURE__ */ new Set();
  let length = 0;
  for (const part of splitRoutingPath(pathPrefix)) {
    const pattern = getPattern(part);
    if (pattern && pattern !== "*") {
      const name = pattern[1];
      if (paramNames.has(name)) throw new Error(`mount(): Duplicate path parameter "${name}" in "${routePath}".`);
      paramNames.add(name);
    }
    if (pattern && pattern !== "*" && pattern[2] !== true) {
      const value = matchResult.length === 2 ? matchResult[1][matchResult[0][c.req.routeIndex][1][pattern[1]]] : matchResult[0][c.req.routeIndex][1][pattern[1]];
      length += value.length + 1;
    } else if (pattern || part.endsWith("*")) {
      const end = path.indexOf("/", length + 1);
      length = end === -1 ? path.length : end;
    } else length += part.length + 1;
  }
  return length;
}, "getPathPrefixLength");
var createMountedRequest = /* @__PURE__ */ __name((c, pathPrefix, routePath) => {
  if (/[^/]\*$/.test(routePath)) throw new Error(`mount(): Wildcard must follow "/" in "${routePath}".`);
  const url = new URL(c.req.raw.url);
  url.pathname = stripPathPrefix(url.pathname, c.req.path, getPathPrefixLength(c, pathPrefix, routePath));
  return new Request(url, c.req.raw);
}, "createMountedRequest");

// ../node_modules/hono/dist/hono-base.js
var notFoundHandler = /* @__PURE__ */ __name((c) => {
  return c.text("404 Not Found", 404);
}, "notFoundHandler");
var errorHandler = /* @__PURE__ */ __name((err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, "errorHandler");
var Hono = class Hono2 {
  static {
    __name(this, "Hono");
  }
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string") this.#path = args1;
        else this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler) => {
          this.#addRoute(methodName, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler of handlers) this.#addRoute(methodName, this.#path, handler);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute("ALL", this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono2({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  /**
  * `.route()` allows grouping other Hono instance in routes.
  *
  * @see {@link https://hono.dev/docs/api/routing#grouping}
  *
  * @param {string} path - base Path
  * @param {Hono} app - other Hono instance
  * @returns {Hono} routed Hono instance
  *
  * @example
  * ```ts
  * const app = new Hono()
  * const app2 = new Hono()
  *
  * app2.get("/user", (c) => c.text("user"))
  * app.route("/api", app2) // GET /api/user
  * ```
  */
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler) handler = r.handler;
      else {
        handler = /* @__PURE__ */ __name(async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res, "handler");
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler, r.basePath);
    });
    return this;
  }
  /**
  * `.basePath()` allows base paths to be specified.
  *
  * @see {@link https://hono.dev/docs/api/routing#base-path}
  *
  * @param {string} path - base Path
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * const api = new Hono().basePath('/api')
  * ```
  */
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
  * `.onError()` handles an error and returns a customized Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#error-handling}
  *
  * @param {ErrorHandler} handler - request Handler for error
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.onError((err, c) => {
  *   console.error(`${err}`)
  *   return c.text('Custom Error Message', 500)
  * })
  * ```
  */
  onError = /* @__PURE__ */ __name((handler) => {
    this.errorHandler = handler;
    return this;
  }, "onError");
  /**
  * `.notFound()` allows you to customize a Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#not-found}
  *
  * @param {NotFoundHandler} handler - request handler for not-found
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.notFound((c) => {
  *   return c.text('Custom 404 Message', 404)
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name((handler) => {
    this.#notFoundHandler = handler;
    return this;
  }, "notFound");
  /**
  * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
  *
  * @deprecated Use `mount()` from `hono/mount` instead. `.mount()` will be removed in v5.
  *
  * @see {@link https://hono.dev/docs/api/hono#mount}
  *
  * @param {string} path - base Path
  * @param {Function} applicationHandler - other Request Handler
  * @param {MountOptions} [options] - options of `.mount()`
  * @returns {Hono} mounted Hono instance
  *
  * @example
  * ```ts
  * import { Router as IttyRouter } from 'itty-router'
  * import { Hono } from 'hono'
  * // Create itty-router application
  * const ittyRouter = IttyRouter()
  * // GET /itty-router/hello
  * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
  *
  * const app = new Hono()
  * app.mount('/itty-router', ittyRouter.handle)
  * ```
  *
  * @example
  * ```ts
  * const app = new Hono()
  * // Send the request to another application without modification.
  * app.mount('/app', anotherApp, {
  *   replaceRequest: (req) => req,
  * })
  * ```
  */
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") optionHandler = options;
      else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false) replaceRequest = /* @__PURE__ */ __name((request) => request, "replaceRequest");
        else replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    const mergedPath = mergePath(this._basePath, path);
    const defaultReplaceRequest = /* @__PURE__ */ __name((c) => createMountedRequest(c, mergedPath.replace(/\/$/, ""), mergePath(mergedPath, "*")), "defaultReplaceRequest");
    const handler = /* @__PURE__ */ __name(async (c, next) => {
      const res = await applicationHandler(replaceRequest ? replaceRequest(c.req.raw) : defaultReplaceRequest(c), ...getOptions(c));
      if (res) return res;
      await next();
    }, "handler");
    this.#addRoute("ALL", mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler, baseRoutePath) {
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler
    };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) return this.errorHandler(err, c);
    throw err;
  }
  #dispatch(request, executionCtx, env2, method) {
    if (method === "HEAD") return (async () => new Response(null, await this.#dispatch(request, executionCtx, env2, "GET")))();
    const path = this.getPath(request, { env: env2 });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env: env2,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context2 = await composed(c);
        if (!context2.finalized) throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context2.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  /**
  * `.fetch()` will be entry point of your app.
  *
  * @see {@link https://hono.dev/docs/api/hono#fetch}
  *
  * @param {Request} request - request Object of request
  * @param {Env} env - env Object
  * @param {ExecutionContext} executionCtx - context of execution
  * @returns {Response | Promise<Response>} response of request
  *
  */
  fetch = /* @__PURE__ */ __name((request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  }, "fetch");
  /**
  * `.request()` is a useful method for testing.
  * You can pass a URL or pathname to send a GET request.
  * app will return a Response object.
  * ```ts
  * test('GET /hello is ok', async () => {
  *   const res = await app.request('/hello')
  *   expect(res.status).toBe(200)
  * })
  * ```
  * @see https://hono.dev/docs/api/hono#request
  */
  request = /* @__PURE__ */ __name((input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  }, "request");
  /**
  * `.fire()` automatically adds a global fetch event listener.
  * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
  * @deprecated
  * Use `fire` from `hono/service-worker` instead.
  * ```ts
  * import { Hono } from 'hono'
  * import { fire } from 'hono/service-worker'
  *
  * const app = new Hono()
  * // ...
  * fire(app)
  * ```
  * @see https://hono.dev/docs/api/hono#fire
  * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
  * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
  */
  fire = /* @__PURE__ */ __name(() => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  }, "fire");
};

// ../node_modules/hono/dist/router/utils.js
var createNullObject = /* @__PURE__ */ __name(() => /* @__PURE__ */ Object.create(null), "createNullObject");

// ../node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = /* @__PURE__ */ __name(((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch) return staticMatch;
    const match3 = path2.match(matcher[0]);
    if (!match3) return [[], emptyParam];
    const index2 = match3.indexOf("", 1);
    return [matcher[1][index2], match3];
  }), "match");
  this.match = match2;
  return match2(method, path);
}
__name(match, "match");

// ../node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = "[^]*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/[^]*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1) return 1;
  if (a === "[^]*" || a === "(?:|/[^]*)") return b === "[^]*" ? -1 : 1;
  else if (b === "[^]*" || b === "(?:|/[^]*)") return -1;
  if (a === "[^/]+") return 1;
  else if (b === "[^/]+") return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
__name(compareKey, "compareKey");
var Node = class Node2 {
  static {
    __name(this, "Node");
  }
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index2, paramMap, context2, keys) {
    let node = this;
    for (let i = 0, len = tokens.length; i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ONLY_WILDCARD_REG_EXP_STR
      ] : [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (new RegExp(regexpStr).test("")) throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr)) throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr)) throw PATH_ERROR;
        }
        keys.push(regexpStr);
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== "[^]*" && regexpStr !== "(?:|/[^]*)") {
            for (const k in node.#children) if ((regexpStr.length > 1 || k.length > 1) && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node2();
        }
        if (name !== "") {
          nextNode.#varIndex ??= context2.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        keys.push(token);
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children) if (k.length > 1 && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          nextNode = node.#children[token] = new Node2();
        }
      }
      node = nextNode;
    }
    if (node.#index !== void 0) throw PATH_ERROR;
    node.#index = index2;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1) strList.unshift(`#${this.#index}`);
    if (strList.length === 0) return "";
    if (strList.length === 1) return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
};

// ../node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = class {
  static {
    __name(this, "Trie");
  }
  #context = { varIndex: 0 };
  #root = new Node();
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    const keys = [];
    if (isStatic) {
      this.#root.insert(path.split(""), -1, [], this.#context, keys);
      this.paths[path] = [
        -1,
        [],
        keys
      ];
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0; ; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./gs) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) if (tokens[j].indexOf(mark) !== -1) {
        tokens[j] = tokens[j].replace(mark, groups[i][1]);
        break;
      }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, keys);
    this.paths[path] = [
      this.#index++,
      paramAssoc,
      keys
    ];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") return [
      /^$/,
      [],
      []
    ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
};

// ../node_modules/hono/dist/router/reg-exp-router/router.js
function endsWithWildcard(keys) {
  const tail = keys[keys.length - 1];
  return tail === "[^]*" || tail === "(?:|/[^]*)";
}
__name(endsWithWildcard, "endsWithWildcard");
function covers(wildcard, target) {
  const last = wildcard.length - 1;
  for (let i = 0; i < last; i++) if (wildcard[i] !== target[i]) return false;
  return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
__name(covers, "covers");
var RegExpRouter = class {
  static {
    __name(this, "RegExpRouter");
  }
  name = "RegExpRouter";
  #handlers;
  #tries;
  constructor() {
    this.#handlers = { ["ALL"]: [] };
    this.#tries = { ["ALL"]: new Trie() };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler) {
    const handlers = this.#handlers;
    if (!handlers) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    const tries = this.#tries;
    if (!handlers[method]) {
      tries[method] = new Trie();
      handlers[method] = [...handlers["ALL"]];
      for (const p in tries["ALL"].paths) this.#insertPath(method, p);
    }
    if (path === "/*") path = "*";
    const methods = method === "ALL" ? Object.keys(handlers) : [method];
    const paths = checkOptionalParameter(path) || [path];
    for (const path2 of paths) for (const m of methods) {
      if (!tries[m].paths[path2]) this.#insertPath(m, path2);
      handlers[m].push([handler, path2]);
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#handlers)) matchers[method] = this.#buildMatcher(method);
    this.#handlers = this.#tries = void 0;
    return matchers;
  }
  #buildMatcher(method) {
    const handlers = this.#handlers[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    const own = createNullObject();
    const entries = handlers.map(([h, p], i) => {
      (own[p] ??= []).push(i);
      return [h, trie.paths[p][1].reduceRight((map, [key, varIndex]) => {
        map[key] = paramReplacementMap[varIndex];
        return map;
      }, createNullObject())];
    });
    const wildcards = Object.keys(own).filter((p) => endsWithWildcard(trie.paths[p][2]));
    for (const path in trie.paths) {
      const [index2, , keys] = trie.paths[path];
      const indexes = [...own[path]];
      for (const p of wildcards) if (p !== path && covers(trie.paths[p][2], keys)) indexes.push(...own[p]);
      const data = indexes.sort((a, b) => a - b).map((i) => entries[i]);
      if (index2 === -1) {
        const last = Math.max(-1, ...data.flatMap(([, map]) => Object.values(map)));
        staticMap[path] = [data, last === -1 ? emptyParam : path.match(regexp).slice(0, last + 1)];
      } else handlerData[index2] = data;
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
};

// ../node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = class {
  static {
    __name(this, "SmartRouter");
  }
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.#routes) throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) router.add(...routes[i2]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
};

// ../node_modules/hono/dist/router/trie-router/node.js
var emptyParams = createNullObject();
var order = 0;
var Node3 = class Node4 {
  static {
    __name(this, "Node");
  }
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set();
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (nextP === void 0 && p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node4();
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam) possibleKeys.add(pattern[1]);
    }
    curNode.#methods.push({ [method]: {
      handler,
      possibleKeys: [...possibleKeys],
      score: ++order
    } });
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
          const key = handlerSet.possibleKeys[i2];
          handlerSet.params[key] = params?.[key] && !i2 ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern === "*") {
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true) continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              if (!Object.hasOwn(params, name)) params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            if (!Object.hasOwn(params, name)) params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1]) handlerSets.sort((a, b) => {
      return a.score - b.score;
    });
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
};

// ../node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
  static {
    __name(this, "TrieRouter");
  }
  name = "TrieRouter";
  #node = new Node3();
  add(method, path, handler) {
    for (const result of checkOptionalParameter(path) || [path]) this.#node.insert(method, result, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};

// ../node_modules/hono/dist/hono.js
var Hono3 = class extends Hono {
  static {
    __name(this, "Hono");
  }
  /**
  * Creates an instance of the Hono class.
  *
  * @param options - Optional configuration options for the Hono instance.
  */
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
  }
};

// ../node_modules/hono/dist/middleware/cors/index.js
var cors = /* @__PURE__ */ __name((options) => {
  const opts = {
    origin: "*",
    allowMethods: [
      "GET",
      "HEAD",
      "PUT",
      "POST",
      "DELETE",
      "PATCH",
      "QUERY"
    ],
    allowHeaders: [],
    exposeHeaders: [],
    ...options
  };
  const exposeHeadersStr = opts.exposeHeaders?.length ? opts.exposeHeaders.join(",") : void 0;
  const allowHeadersStr = opts.allowHeaders?.length ? opts.allowHeaders.join(",") : void 0;
  const findAllowOrigin = ((optsOrigin) => {
    if (typeof optsOrigin === "string") {
      if (optsOrigin === "*") return () => optsOrigin;
      else return (origin) => optsOrigin === origin ? origin : null;
    } else if (typeof optsOrigin === "function") return optsOrigin;
    else return (origin) => optsOrigin.includes(origin) ? origin : null;
  })(opts.origin);
  const findAllowMethods = ((optsAllowMethods) => {
    if (typeof optsAllowMethods === "function") return async (origin, c) => (await optsAllowMethods(origin, c)).join(",");
    else if (Array.isArray(optsAllowMethods)) {
      const methodsStr = optsAllowMethods.join(",");
      return () => methodsStr;
    } else return () => "";
  })(opts.allowMethods);
  return /* @__PURE__ */ __name(async function cors2(c, next) {
    function set(key, value) {
      c.res.headers.set(key, value);
    }
    __name(set, "set");
    const allowOrigin = await findAllowOrigin(c.req.header("origin") || "", c);
    if (allowOrigin) set("Access-Control-Allow-Origin", allowOrigin);
    if (opts.credentials) set("Access-Control-Allow-Credentials", "true");
    if (exposeHeadersStr) set("Access-Control-Expose-Headers", exposeHeadersStr);
    if (c.req.method === "OPTIONS") {
      if (opts.origin !== "*") c.res.headers.append("Vary", "Origin");
      if (opts.maxAge != null) set("Access-Control-Max-Age", opts.maxAge.toString());
      const allowMethods = await findAllowMethods(c.req.header("origin") || "", c);
      if (allowMethods) set("Access-Control-Allow-Methods", allowMethods);
      let headersStr = allowHeadersStr;
      if (!headersStr) {
        const requestHeaders = c.req.header("Access-Control-Request-Headers");
        if (requestHeaders) headersStr = requestHeaders.split(",").map((h) => h.trim()).join(",");
      }
      if (headersStr) {
        set("Access-Control-Allow-Headers", headersStr);
        c.res.headers.append("Vary", "Access-Control-Request-Headers");
      }
      c.res.headers.delete("Content-Length");
      c.res.headers.delete("Content-Type");
      return new Response(null, {
        headers: c.res.headers,
        status: 204,
        statusText: "No Content"
      });
    }
    await next();
    if (opts.origin !== "*") c.header("Vary", "Origin", { append: true });
  }, "cors");
}, "cors");

// ../node_modules/hono/dist/utils/color.js
function getColorEnabled() {
  const { process, Deno } = globalThis;
  return !(typeof Deno?.noColor === "boolean" ? Deno.noColor : process !== void 0 ? "NO_COLOR" in process?.env : false);
}
__name(getColorEnabled, "getColorEnabled");
async function getColorEnabledAsync() {
  const { navigator } = globalThis;
  const cfWorkers = "cloudflare:workers";
  return !(navigator !== void 0 && navigator.userAgent === "Cloudflare-Workers" ? await (async () => {
    try {
      return "NO_COLOR" in ((await import(cfWorkers)).env ?? {});
    } catch {
      return false;
    }
  })() : !getColorEnabled());
}
__name(getColorEnabledAsync, "getColorEnabledAsync");

// ../node_modules/hono/dist/middleware/logger/index.js
var humanize = /* @__PURE__ */ __name((times) => {
  const [delimiter, separator] = [",", "."];
  return times.map((v) => v.replace(/(\d)(?=(\d\d\d)+(?!\d))/g, "$1" + delimiter)).join(separator);
}, "humanize");
var time3 = /* @__PURE__ */ __name((start) => {
  const delta = Date.now() - start;
  return humanize([delta < 1e3 ? delta + "ms" : Math.round(delta / 1e3) + "s"]);
}, "time");
var colorStatus = /* @__PURE__ */ __name(async (status) => {
  if (await getColorEnabledAsync()) switch (status / 100 | 0) {
    case 5:
      return `\x1B[31m${status}\x1B[0m`;
    case 4:
      return `\x1B[33m${status}\x1B[0m`;
    case 3:
      return `\x1B[36m${status}\x1B[0m`;
    case 2:
      return `\x1B[32m${status}\x1B[0m`;
  }
  return `${status}`;
}, "colorStatus");
async function log3(fn, prefix, method, path, status = 0, elapsed) {
  fn(prefix === "<--" ? `${prefix} ${method} ${path}` : `${prefix} ${method} ${path} ${await colorStatus(status)} ${elapsed}`);
}
__name(log3, "log");
var logger = /* @__PURE__ */ __name((fn = console.log) => {
  return /* @__PURE__ */ __name(async function logger2(c, next) {
    const { method, url } = c.req;
    const path = url.slice(url.indexOf("/", 8));
    await log3(fn, "<--", method, path);
    const start = Date.now();
    await next();
    await log3(fn, "-->", method, path, c.res.status, time3(start));
  }, "logger");
}, "logger");

// ../node_modules/hono/dist/middleware/secure-headers/secure-headers.js
var HEADERS_MAP = {
  crossOriginEmbedderPolicy: ["Cross-Origin-Embedder-Policy", "require-corp"],
  crossOriginResourcePolicy: ["Cross-Origin-Resource-Policy", "same-origin"],
  crossOriginOpenerPolicy: ["Cross-Origin-Opener-Policy", "same-origin"],
  originAgentCluster: ["Origin-Agent-Cluster", "?1"],
  referrerPolicy: ["Referrer-Policy", "no-referrer"],
  strictTransportSecurity: ["Strict-Transport-Security", "max-age=15552000; includeSubDomains"],
  xContentTypeOptions: ["X-Content-Type-Options", "nosniff"],
  xDnsPrefetchControl: ["X-DNS-Prefetch-Control", "off"],
  xDownloadOptions: ["X-Download-Options", "noopen"],
  xFrameOptions: ["X-Frame-Options", "SAMEORIGIN"],
  xPermittedCrossDomainPolicies: ["X-Permitted-Cross-Domain-Policies", "none"],
  xXssProtection: ["X-XSS-Protection", "0"]
};
var DEFAULT_OPTIONS = {
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: true,
  crossOriginOpenerPolicy: true,
  originAgentCluster: true,
  referrerPolicy: true,
  strictTransportSecurity: true,
  xContentTypeOptions: true,
  xDnsPrefetchControl: true,
  xDownloadOptions: true,
  xFrameOptions: true,
  xPermittedCrossDomainPolicies: true,
  xXssProtection: true,
  removePoweredBy: true,
  permissionsPolicy: {}
};
var secureHeaders = /* @__PURE__ */ __name((customOptions) => {
  const options = {
    ...DEFAULT_OPTIONS,
    ...customOptions
  };
  const headersToSet = getFilteredHeaders(options);
  const callbacks = [];
  if (options.contentSecurityPolicy) {
    const [callback, value] = getCSPDirectives(options.contentSecurityPolicy, "Content-Security-Policy");
    if (callback) callbacks.push(callback);
    headersToSet.push(["Content-Security-Policy", value]);
  }
  if (options.contentSecurityPolicyReportOnly) {
    const [callback, value] = getCSPDirectives(options.contentSecurityPolicyReportOnly, "Content-Security-Policy-Report-Only");
    if (callback) callbacks.push(callback);
    headersToSet.push(["Content-Security-Policy-Report-Only", value]);
  }
  if (options.permissionsPolicy && Object.keys(options.permissionsPolicy).length > 0) headersToSet.push(["Permissions-Policy", getPermissionsPolicyDirectives(options.permissionsPolicy)]);
  if (options.reportingEndpoints) headersToSet.push(["Reporting-Endpoints", getReportingEndpoints(options.reportingEndpoints)]);
  if (options.reportTo) headersToSet.push(["Report-To", getReportToOptions(options.reportTo)]);
  return /* @__PURE__ */ __name(async function secureHeaders2(ctx, next) {
    const headersToSetForReq = callbacks.length === 0 ? headersToSet : callbacks.reduce((acc, cb) => cb(ctx, acc), headersToSet);
    await next();
    setHeaders(ctx, headersToSetForReq);
    if (options?.removePoweredBy) ctx.res.headers.delete("X-Powered-By");
  }, "secureHeaders");
}, "secureHeaders");
function getFilteredHeaders(options) {
  return Object.entries(HEADERS_MAP).filter(([key]) => options[key]).map(([key, defaultValue]) => {
    const overrideValue = options[key];
    return typeof overrideValue === "string" ? [defaultValue[0], overrideValue] : defaultValue;
  });
}
__name(getFilteredHeaders, "getFilteredHeaders");
function getCSPDirectives(contentSecurityPolicy, headerName) {
  const callbacks = [];
  const resultValues = [];
  for (const [directive, value] of Object.entries(contentSecurityPolicy)) {
    const valueArray = Array.isArray(value) ? value : [value];
    valueArray.forEach((value2, i) => {
      if (typeof value2 === "function") {
        const index2 = i * 2 + 2 + resultValues.length;
        callbacks.push((ctx, values2) => {
          values2[index2] = value2(ctx, directive);
        });
      }
    });
    resultValues.push(directive.replace(/[A-Z]+(?![a-z])|[A-Z]/g, (match2, offset) => offset ? "-" + match2.toLowerCase() : match2.toLowerCase()), ...valueArray.flatMap((value2) => [" ", value2]), "; ");
  }
  resultValues.pop();
  return callbacks.length === 0 ? [void 0, resultValues.join("")] : [(ctx, headersToSet) => headersToSet.map((values2) => {
    if (values2[0] === headerName) {
      const clone = values2[1].slice();
      callbacks.forEach((cb) => {
        cb(ctx, clone);
      });
      return [values2[0], clone.join("")];
    } else return values2;
  }), resultValues];
}
__name(getCSPDirectives, "getCSPDirectives");
function getPermissionsPolicyDirectives(policy) {
  return Object.entries(policy).map(([directive, value]) => {
    const kebabDirective = camelToKebab(directive);
    if (typeof value === "boolean") return `${kebabDirective}=${value ? "*" : "()"}`;
    if (Array.isArray(value)) {
      if (value.length === 0) return `${kebabDirective}=()`;
      if (value.length === 1 && value[0] === "*") return `${kebabDirective}=*`;
      if (value.length === 1 && value[0] === "none") return `${kebabDirective}=()`;
      return `${kebabDirective}=(${value.map((item) => ["self", "src"].includes(item) ? item : `"${item}"`).join(" ")})`;
    }
    return "";
  }).filter(Boolean).join(", ");
}
__name(getPermissionsPolicyDirectives, "getPermissionsPolicyDirectives");
function camelToKebab(str) {
  return str.replace(/([a-z\d])([A-Z])/g, "$1-$2").toLowerCase();
}
__name(camelToKebab, "camelToKebab");
function getReportingEndpoints(reportingEndpoints = []) {
  return reportingEndpoints.map((endpoint) => `${endpoint.name}="${endpoint.url}"`).join(", ");
}
__name(getReportingEndpoints, "getReportingEndpoints");
function getReportToOptions(reportTo = []) {
  return reportTo.map((option) => JSON.stringify(option)).join(", ");
}
__name(getReportToOptions, "getReportToOptions");
function setHeaders(ctx, headersToSet) {
  headersToSet.forEach(([header, value]) => {
    ctx.res.headers.set(header, value);
  });
}
__name(setHeaders, "setHeaders");

// ../shared/src/constants.ts
var MEDIA_LIMITS = {
  image: {
    maxBytes: 10 * 1024 * 1024,
    // 10 MB
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"]
  },
  video: {
    maxBytes: 100 * 1024 * 1024,
    // 100 MB
    mimeTypes: ["video/mp4", "video/webm"]
  }
};
var PAGE_SIZE = {
  default: 12,
  max: 50
};
var PASSWORD = {
  min: 10,
  max: 200
};
var USERNAME = {
  min: 3,
  max: 30,
  pattern: /^[a-z0-9._]+$/,
  reserved: [
    "admin",
    "administrator",
    "alix",
    "api",
    "support",
    "help",
    "settings",
    "login",
    "register",
    "explore",
    "search",
    "about",
    "terms",
    "privacy",
    "root",
    "system",
    "official",
    "moderator"
  ]
};
var STORY_TTL_MS = 24 * 60 * 60 * 1e3;
var SESSION = {
  cookieName: "alix_session",
  ttlSeconds: 60 * 60 * 24 * 30,
  // 30 days
  ttlShortSeconds: 60 * 60 * 12,
  // when "remember me" is off
  refreshAfterSeconds: 60 * 60 * 24
  // rolling refresh threshold
};
var API_ERROR_CODES = {
  BAD_REQUEST: "bad_request",
  VALIDATION: "validation_error",
  UNAUTHORIZED: "unauthorized",
  FORBIDDEN: "forbidden",
  NOT_FOUND: "not_found",
  CONFLICT: "conflict",
  RATE_LIMITED: "rate_limited",
  PAYLOAD_TOO_LARGE: "payload_too_large",
  INTERNAL: "internal_error"
};

// ../shared/src/music.ts
var MUSIC_TRACKS = [
  {
    id: "hip-hop-02",
    title: "Hip Hop 02",
    artist: "Lily J",
    src: "/music/hip-hop-02.mp3",
    durationSeconds: 115,
    genre: "Hip hop",
    mood: "Confident",
    license: { name: "Mixkit Stock Music Free License", url: "https://mixkit.co/license/#musicFree" }
  },
  {
    id: "hazy-after-hours",
    title: "Hazy After Hours",
    artist: "Alejandro Maga\xF1a (A. M.)",
    src: "/music/hazy-after-hours.mp3",
    durationSeconds: 127,
    genre: "Electronic",
    mood: "Late night",
    license: { name: "Mixkit Stock Music Free License", url: "https://mixkit.co/license/#musicFree" }
  },
  {
    id: "driving-ambition",
    title: "Driving Ambition",
    artist: "Ahjay Stelino",
    src: "/music/driving-ambition.mp3",
    durationSeconds: 102,
    genre: "Cinematic",
    mood: "Uplifting",
    license: { name: "Mixkit Stock Music Free License", url: "https://mixkit.co/license/#musicFree" }
  },
  {
    id: "serene-view",
    title: "Serene View",
    artist: "Arulo",
    src: "/music/serene-view.mp3",
    durationSeconds: 114,
    genre: "Chill",
    mood: "Calm",
    license: { name: "Mixkit Stock Music Free License", url: "https://mixkit.co/license/#musicFree" }
  },
  {
    id: "gimme-that-groove",
    title: "Gimme that Groove!",
    artist: "Michael Ramir C.",
    src: "/music/gimme-that-groove.mp3",
    durationSeconds: 88,
    genre: "Funk",
    mood: "Upbeat",
    license: { name: "Mixkit Stock Music Free License", url: "https://mixkit.co/license/#musicFree" }
  },
  {
    id: "cat-walk",
    title: "Cat Walk",
    artist: "Arulo",
    src: "/music/cat-walk.mp3",
    durationSeconds: 124,
    genre: "House",
    mood: "Energetic",
    license: { name: "Mixkit Stock Music Free License", url: "https://mixkit.co/license/#musicFree" }
  },
  {"id": "where-im-high", "title": "Where I'm High", "artist": "Loyalty Freak Music", "src": "/music/where-im-high.mp3", "durationSeconds": 171, "genre": "Lo-fi", "mood": "Dreamy", "license": {"name": "CC0 1.0 Universal", "url": "https://creativecommons.org/publicdomain/zero/1.0/"}, "sourceUrl": "https://loyaltyfreakmusic.com/music/chill-for-real/"},
  {"id": "happy-sadie", "title": "Happy Sadie", "artist": "Loyalty Freak Music", "src": "/music/happy-sadie.mp3", "durationSeconds": 147, "genre": "Lo-fi", "mood": "Bright", "license": {"name": "CC0 1.0 Universal", "url": "https://creativecommons.org/publicdomain/zero/1.0/"}, "sourceUrl": "https://loyaltyfreakmusic.com/music/chill-for-real/"},
  {"id": "its-spooky", "title": "It’s spooky", "artist": "Loyalty Freak Music", "src": "/music/its-spooky.mp3", "durationSeconds": 171, "genre": "Lo-fi", "mood": "Atmospheric", "license": {"name": "CC0 1.0 Universal", "url": "https://creativecommons.org/publicdomain/zero/1.0/"}, "sourceUrl": "https://loyaltyfreakmusic.com/music/chill-for-real/"},
  {"id": "eyes-vibrating", "title": "They are looking into my soul and their eyes are vibrating, a lot", "artist": "Loyalty Freak Music", "src": "/music/eyes-vibrating.mp3", "durationSeconds": 213, "genre": "Lo-fi", "mood": "Dreamy", "license": {"name": "CC0 1.0 Universal", "url": "https://creativecommons.org/publicdomain/zero/1.0/"}, "sourceUrl": "https://loyaltyfreakmusic.com/music/chill-for-real/"},
  {"id": "soft-as-a-dry-pillow", "title": "Soft as a dry pillow", "artist": "Loyalty Freak Music", "src": "/music/soft-as-a-dry-pillow.mp3", "durationSeconds": 182, "genre": "Lo-fi", "mood": "Calm", "license": {"name": "CC0 1.0 Universal", "url": "https://creativecommons.org/publicdomain/zero/1.0/"}, "sourceUrl": "https://loyaltyfreakmusic.com/music/chill-for-real/"},
  {"id": "vroom-vroom-heart-heart", "title": "Vroom Vroom Heart Heart", "artist": "Loyalty Freak Music", "src": "/music/vroom-vroom-heart-heart.mp3", "durationSeconds": 203, "genre": "Lo-fi", "mood": "Upbeat", "license": {"name": "CC0 1.0 Universal", "url": "https://creativecommons.org/publicdomain/zero/1.0/"}, "sourceUrl": "https://loyaltyfreakmusic.com/music/chill-for-real/"}
];
function musicTrackById(id2) {
  if (!id2) return null;
  return MUSIC_TRACKS.find((track) => track.id === id2) ?? null;
}
__name(musicTrackById, "musicTrackById");

// ../node_modules/zod/v3/external.js
var external_exports = {};
__export(external_exports, {
  BRAND: () => BRAND,
  DIRTY: () => DIRTY,
  EMPTY_PATH: () => EMPTY_PATH,
  INVALID: () => INVALID,
  NEVER: () => NEVER,
  OK: () => OK,
  ParseStatus: () => ParseStatus,
  Schema: () => ZodType,
  ZodAny: () => ZodAny,
  ZodArray: () => ZodArray,
  ZodBigInt: () => ZodBigInt,
  ZodBoolean: () => ZodBoolean,
  ZodBranded: () => ZodBranded,
  ZodCatch: () => ZodCatch,
  ZodDate: () => ZodDate,
  ZodDefault: () => ZodDefault,
  ZodDiscriminatedUnion: () => ZodDiscriminatedUnion,
  ZodEffects: () => ZodEffects,
  ZodEnum: () => ZodEnum,
  ZodError: () => ZodError,
  ZodFirstPartyTypeKind: () => ZodFirstPartyTypeKind,
  ZodFunction: () => ZodFunction,
  ZodIntersection: () => ZodIntersection,
  ZodIssueCode: () => ZodIssueCode,
  ZodLazy: () => ZodLazy,
  ZodLiteral: () => ZodLiteral,
  ZodMap: () => ZodMap,
  ZodNaN: () => ZodNaN,
  ZodNativeEnum: () => ZodNativeEnum,
  ZodNever: () => ZodNever,
  ZodNull: () => ZodNull,
  ZodNullable: () => ZodNullable,
  ZodNumber: () => ZodNumber,
  ZodObject: () => ZodObject,
  ZodOptional: () => ZodOptional,
  ZodParsedType: () => ZodParsedType,
  ZodPipeline: () => ZodPipeline,
  ZodPromise: () => ZodPromise,
  ZodReadonly: () => ZodReadonly,
  ZodRecord: () => ZodRecord,
  ZodSchema: () => ZodType,
  ZodSet: () => ZodSet,
  ZodString: () => ZodString,
  ZodSymbol: () => ZodSymbol,
  ZodTransformer: () => ZodEffects,
  ZodTuple: () => ZodTuple,
  ZodType: () => ZodType,
  ZodUndefined: () => ZodUndefined,
  ZodUnion: () => ZodUnion,
  ZodUnknown: () => ZodUnknown,
  ZodVoid: () => ZodVoid,
  addIssueToContext: () => addIssueToContext,
  any: () => anyType,
  array: () => arrayType,
  bigint: () => bigIntType,
  boolean: () => booleanType,
  coerce: () => coerce,
  custom: () => custom,
  date: () => dateType,
  datetimeRegex: () => datetimeRegex,
  defaultErrorMap: () => en_default,
  discriminatedUnion: () => discriminatedUnionType,
  effect: () => effectsType,
  enum: () => enumType,
  function: () => functionType,
  getErrorMap: () => getErrorMap,
  getParsedType: () => getParsedType,
  instanceof: () => instanceOfType,
  intersection: () => intersectionType,
  isAborted: () => isAborted,
  isAsync: () => isAsync,
  isDirty: () => isDirty,
  isValid: () => isValid,
  late: () => late,
  lazy: () => lazyType,
  literal: () => literalType,
  makeIssue: () => makeIssue,
  map: () => mapType,
  nan: () => nanType,
  nativeEnum: () => nativeEnumType,
  never: () => neverType,
  null: () => nullType,
  nullable: () => nullableType,
  number: () => numberType,
  object: () => objectType,
  objectUtil: () => objectUtil,
  oboolean: () => oboolean,
  onumber: () => onumber,
  optional: () => optionalType,
  ostring: () => ostring,
  pipeline: () => pipelineType,
  preprocess: () => preprocessType,
  promise: () => promiseType,
  quotelessJson: () => quotelessJson,
  record: () => recordType,
  set: () => setType,
  setErrorMap: () => setErrorMap,
  strictObject: () => strictObjectType,
  string: () => stringType,
  symbol: () => symbolType,
  transformer: () => effectsType,
  tuple: () => tupleType,
  undefined: () => undefinedType,
  union: () => unionType,
  unknown: () => unknownType,
  util: () => util,
  void: () => voidType
});

// ../node_modules/zod/v3/helpers/util.js
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  __name(assertIs, "assertIs");
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  __name(assertNever, "assertNever");
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  __name(joinValues, "joinValues");
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
var ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
var getParsedType = /* @__PURE__ */ __name((data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
}, "getParsedType");

// ../node_modules/zod/v3/ZodError.js
var ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
var quotelessJson = /* @__PURE__ */ __name((obj) => {
  const json = JSON.stringify(obj, null, 2);
  return json.replace(/"([^"]+)":/g, "$1:");
}, "quotelessJson");
var ZodError = class _ZodError extends Error {
  static {
    __name(this, "ZodError");
  }
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = /* @__PURE__ */ __name((error3) => {
      for (const issue of error3.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    }, "processError");
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof _ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
};
ZodError.create = (issues) => {
  const error3 = new ZodError(issues);
  return error3;
};

// ../node_modules/zod/v3/locales/en.js
var errorMap = /* @__PURE__ */ __name((issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
}, "errorMap");
var en_default = errorMap;

// ../node_modules/zod/v3/errors.js
var overrideErrorMap = en_default;
function setErrorMap(map) {
  overrideErrorMap = map;
}
__name(setErrorMap, "setErrorMap");
function getErrorMap() {
  return overrideErrorMap;
}
__name(getErrorMap, "getErrorMap");

// ../node_modules/zod/v3/helpers/parseUtil.js
var makeIssue = /* @__PURE__ */ __name((params) => {
  const { data, path, errorMaps, issueData } = params;
  const fullPath = [...path, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
}, "makeIssue");
var EMPTY_PATH = [];
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === en_default ? void 0 : en_default
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
__name(addIssueToContext, "addIssueToContext");
var ParseStatus = class _ParseStatus {
  static {
    __name(this, "ParseStatus");
  }
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return _ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
};
var INVALID = Object.freeze({
  status: "aborted"
});
var DIRTY = /* @__PURE__ */ __name((value) => ({ status: "dirty", value }), "DIRTY");
var OK = /* @__PURE__ */ __name((value) => ({ status: "valid", value }), "OK");
var isAborted = /* @__PURE__ */ __name((x) => x.status === "aborted", "isAborted");
var isDirty = /* @__PURE__ */ __name((x) => x.status === "dirty", "isDirty");
var isValid = /* @__PURE__ */ __name((x) => x.status === "valid", "isValid");
var isAsync = /* @__PURE__ */ __name((x) => typeof Promise !== "undefined" && x instanceof Promise, "isAsync");

// ../node_modules/zod/v3/helpers/errorUtil.js
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message?.message;
})(errorUtil || (errorUtil = {}));

// ../node_modules/zod/v3/types.js
var ParseInputLazyPath = class {
  static {
    __name(this, "ParseInputLazyPath");
  }
  constructor(parent, value, path, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
};
var handleResult = /* @__PURE__ */ __name((ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error3 = new ZodError(ctx.common.issues);
        this._error = error3;
        return this._error;
      }
    };
  }
}, "handleResult");
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = /* @__PURE__ */ __name((iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  }, "customMap");
  return { errorMap: customMap, description };
}
__name(processCreateParams, "processCreateParams");
var ZodType = class {
  static {
    __name(this, "ZodType");
  }
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: params?.async ?? false,
        contextualErrorMap: params?.errorMap
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if (err?.message?.toLowerCase()?.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params?.errorMap,
        async: true
      },
      path: params?.path || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = /* @__PURE__ */ __name((val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    }, "getIssueProperties");
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = /* @__PURE__ */ __name(() => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      }), "setError");
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: /* @__PURE__ */ __name((data) => this["~validate"](data), "validate")
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
};
var cuidRegex = /^c[^\s-]{8,}$/i;
var cuid2Regex = /^[0-9a-z]+$/;
var ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
var uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
var nanoidRegex = /^[a-z0-9_-]{21}$/i;
var jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
var durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
var emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
var _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
var emojiRegex;
var ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
var ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
var ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
var base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
var dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
var dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
__name(timeRegexSource, "timeRegexSource");
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
__name(timeRegex, "timeRegex");
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
__name(datetimeRegex, "datetimeRegex");
function isValidIP(ip, version3) {
  if ((version3 === "v4" || !version3) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version3 === "v6" || !version3) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
__name(isValidIP, "isValidIP");
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && decoded?.typ !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
__name(isValidJWT, "isValidJWT");
function isValidCidr(ip, version3) {
  if ((version3 === "v4" || !version3) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version3 === "v6" || !version3) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
__name(isValidCidr, "isValidCidr");
var ZodString = class _ZodString extends ZodType {
  static {
    __name(this, "ZodString");
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      offset: options?.offset ?? false,
      local: options?.local ?? false,
      ...errorUtil.errToObj(options?.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof options?.precision === "undefined" ? null : options?.precision,
      ...errorUtil.errToObj(options?.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options?.position,
      ...errorUtil.errToObj(options?.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new _ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
__name(floatSafeRemainder, "floatSafeRemainder");
var ZodNumber = class _ZodNumber extends ZodType {
  static {
    __name(this, "ZodNumber");
  }
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
};
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodBigInt = class _ZodBigInt extends ZodType {
  static {
    __name(this, "ZodBigInt");
  }
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new _ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new _ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
};
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: params?.coerce ?? false,
    ...processCreateParams(params)
  });
};
var ZodBoolean = class extends ZodType {
  static {
    __name(this, "ZodBoolean");
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: params?.coerce || false,
    ...processCreateParams(params)
  });
};
var ZodDate = class _ZodDate extends ZodType {
  static {
    __name(this, "ZodDate");
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new _ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
};
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: params?.coerce || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
var ZodSymbol = class extends ZodType {
  static {
    __name(this, "ZodSymbol");
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
var ZodUndefined = class extends ZodType {
  static {
    __name(this, "ZodUndefined");
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
var ZodNull = class extends ZodType {
  static {
    __name(this, "ZodNull");
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
var ZodAny = class extends ZodType {
  static {
    __name(this, "ZodAny");
  }
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
var ZodUnknown = class extends ZodType {
  static {
    __name(this, "ZodUnknown");
  }
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
};
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
var ZodNever = class extends ZodType {
  static {
    __name(this, "ZodNever");
  }
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
};
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
var ZodVoid = class extends ZodType {
  static {
    __name(this, "ZodVoid");
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
};
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
var ZodArray = class _ZodArray extends ZodType {
  static {
    __name(this, "ZodArray");
  }
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new _ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new _ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new _ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: /* @__PURE__ */ __name(() => newShape, "shape")
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
__name(deepPartialify, "deepPartialify");
var ZodObject = class _ZodObject extends ZodType {
  static {
    __name(this, "ZodObject");
  }
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") {
      } else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: /* @__PURE__ */ __name((issue, ctx) => {
          const defaultError = this._def.errorMap?.(issue, ctx).message ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }, "errorMap")
      } : {}
    });
  }
  strip() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new _ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new _ZodObject({
      ...this._def,
      shape: /* @__PURE__ */ __name(() => ({
        ...this._def.shape(),
        ...augmentation
      }), "shape")
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new _ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: /* @__PURE__ */ __name(() => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }), "shape"),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index2) {
    return new _ZodObject({
      ...this._def,
      catchall: index2
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: /* @__PURE__ */ __name(() => shape, "shape")
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: /* @__PURE__ */ __name(() => shape, "shape")
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: /* @__PURE__ */ __name(() => newShape, "shape")
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new _ZodObject({
      ...this._def,
      shape: /* @__PURE__ */ __name(() => newShape, "shape")
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
};
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: /* @__PURE__ */ __name(() => shape, "shape"),
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: /* @__PURE__ */ __name(() => shape, "shape"),
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
var ZodUnion = class extends ZodType {
  static {
    __name(this, "ZodUnion");
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    __name(handleResults, "handleResults");
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
};
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
var getDiscriminator = /* @__PURE__ */ __name((type) => {
  if (type instanceof ZodLazy) {
    return getDiscriminator(type.schema);
  } else if (type instanceof ZodEffects) {
    return getDiscriminator(type.innerType());
  } else if (type instanceof ZodLiteral) {
    return [type.value];
  } else if (type instanceof ZodEnum) {
    return type.options;
  } else if (type instanceof ZodNativeEnum) {
    return util.objectValues(type.enum);
  } else if (type instanceof ZodDefault) {
    return getDiscriminator(type._def.innerType);
  } else if (type instanceof ZodUndefined) {
    return [void 0];
  } else if (type instanceof ZodNull) {
    return [null];
  } else if (type instanceof ZodOptional) {
    return [void 0, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodNullable) {
    return [null, ...getDiscriminator(type.unwrap())];
  } else if (type instanceof ZodBranded) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodReadonly) {
    return getDiscriminator(type.unwrap());
  } else if (type instanceof ZodCatch) {
    return getDiscriminator(type._def.innerType);
  } else {
    return [];
  }
}, "getDiscriminator");
var ZodDiscriminatedUnion = class _ZodDiscriminatedUnion extends ZodType {
  static {
    __name(this, "ZodDiscriminatedUnion");
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const discriminator = this.discriminator;
    const discriminatorValue = ctx.data[discriminator];
    const option = this.optionsMap.get(discriminatorValue);
    if (!option) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union_discriminator,
        options: Array.from(this.optionsMap.keys()),
        path: [discriminator]
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return option._parseAsync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    } else {
      return option._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
    }
  }
  get discriminator() {
    return this._def.discriminator;
  }
  get options() {
    return this._def.options;
  }
  get optionsMap() {
    return this._def.optionsMap;
  }
  /**
   * The constructor of the discriminated union schema. Its behaviour is very similar to that of the normal z.union() constructor.
   * However, it only allows a union of objects, all of which need to share a discriminator property. This property must
   * have a different value for each object in the union.
   * @param discriminator the name of the discriminator property
   * @param types an array of object schemas
   * @param params
   */
  static create(discriminator, options, params) {
    const optionsMap = /* @__PURE__ */ new Map();
    for (const type of options) {
      const discriminatorValues = getDiscriminator(type.shape[discriminator]);
      if (!discriminatorValues.length) {
        throw new Error(`A discriminator value for key \`${discriminator}\` could not be extracted from all schema options`);
      }
      for (const value of discriminatorValues) {
        if (optionsMap.has(value)) {
          throw new Error(`Discriminator property ${String(discriminator)} has duplicate value ${String(value)}`);
        }
        optionsMap.set(value, type);
      }
    }
    return new _ZodDiscriminatedUnion({
      typeName: ZodFirstPartyTypeKind.ZodDiscriminatedUnion,
      discriminator,
      options,
      optionsMap,
      ...processCreateParams(params)
    });
  }
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index2 = 0; index2 < a.length; index2++) {
      const itemA = a[index2];
      const itemB = b[index2];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
__name(mergeValues, "mergeValues");
var ZodIntersection = class extends ZodType {
  static {
    __name(this, "ZodIntersection");
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = /* @__PURE__ */ __name((parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    }, "handleParsed");
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
};
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
var ZodTuple = class _ZodTuple extends ZodType {
  static {
    __name(this, "ZodTuple");
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new _ZodTuple({
      ...this._def,
      rest
    });
  }
};
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
var ZodRecord = class _ZodRecord extends ZodType {
  static {
    __name(this, "ZodRecord");
  }
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new _ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new _ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
};
var ZodMap = class extends ZodType {
  static {
    __name(this, "ZodMap");
  }
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index2) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index2, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index2, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
};
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
var ZodSet = class _ZodSet extends ZodType {
  static {
    __name(this, "ZodSet");
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    __name(finalizeSet, "finalizeSet");
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new _ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new _ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
};
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
var ZodFunction = class _ZodFunction extends ZodType {
  static {
    __name(this, "ZodFunction");
  }
  constructor() {
    super(...arguments);
    this.validate = this.implement;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.function) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.function,
        received: ctx.parsedType
      });
      return INVALID;
    }
    function makeArgsIssue(args, error3) {
      return makeIssue({
        data: args,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_arguments,
          argumentsError: error3
        }
      });
    }
    __name(makeArgsIssue, "makeArgsIssue");
    function makeReturnsIssue(returns, error3) {
      return makeIssue({
        data: returns,
        path: ctx.path,
        errorMaps: [ctx.common.contextualErrorMap, ctx.schemaErrorMap, getErrorMap(), en_default].filter((x) => !!x),
        issueData: {
          code: ZodIssueCode.invalid_return_type,
          returnTypeError: error3
        }
      });
    }
    __name(makeReturnsIssue, "makeReturnsIssue");
    const params = { errorMap: ctx.common.contextualErrorMap };
    const fn = ctx.data;
    if (this._def.returns instanceof ZodPromise) {
      const me = this;
      return OK(async function(...args) {
        const error3 = new ZodError([]);
        const parsedArgs = await me._def.args.parseAsync(args, params).catch((e) => {
          error3.addIssue(makeArgsIssue(args, e));
          throw error3;
        });
        const result = await Reflect.apply(fn, this, parsedArgs);
        const parsedReturns = await me._def.returns._def.type.parseAsync(result, params).catch((e) => {
          error3.addIssue(makeReturnsIssue(result, e));
          throw error3;
        });
        return parsedReturns;
      });
    } else {
      const me = this;
      return OK(function(...args) {
        const parsedArgs = me._def.args.safeParse(args, params);
        if (!parsedArgs.success) {
          throw new ZodError([makeArgsIssue(args, parsedArgs.error)]);
        }
        const result = Reflect.apply(fn, this, parsedArgs.data);
        const parsedReturns = me._def.returns.safeParse(result, params);
        if (!parsedReturns.success) {
          throw new ZodError([makeReturnsIssue(result, parsedReturns.error)]);
        }
        return parsedReturns.data;
      });
    }
  }
  parameters() {
    return this._def.args;
  }
  returnType() {
    return this._def.returns;
  }
  args(...items) {
    return new _ZodFunction({
      ...this._def,
      args: ZodTuple.create(items).rest(ZodUnknown.create())
    });
  }
  returns(returnType) {
    return new _ZodFunction({
      ...this._def,
      returns: returnType
    });
  }
  implement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  strictImplement(func) {
    const validatedFunc = this.parse(func);
    return validatedFunc;
  }
  static create(args, returns, params) {
    return new _ZodFunction({
      args: args ? args : ZodTuple.create([]).rest(ZodUnknown.create()),
      returns: returns || ZodUnknown.create(),
      typeName: ZodFirstPartyTypeKind.ZodFunction,
      ...processCreateParams(params)
    });
  }
};
var ZodLazy = class extends ZodType {
  static {
    __name(this, "ZodLazy");
  }
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
};
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
var ZodLiteral = class extends ZodType {
  static {
    __name(this, "ZodLiteral");
  }
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
};
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values2, params) {
  return new ZodEnum({
    values: values2,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
__name(createZodEnum, "createZodEnum");
var ZodEnum = class _ZodEnum extends ZodType {
  static {
    __name(this, "ZodEnum");
  }
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values2, newDef = this._def) {
    return _ZodEnum.create(values2, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values2, newDef = this._def) {
    return _ZodEnum.create(this.options.filter((opt) => !values2.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
};
ZodEnum.create = createZodEnum;
var ZodNativeEnum = class extends ZodType {
  static {
    __name(this, "ZodNativeEnum");
  }
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
};
ZodNativeEnum.create = (values2, params) => {
  return new ZodNativeEnum({
    values: values2,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
var ZodPromise = class extends ZodType {
  static {
    __name(this, "ZodPromise");
  }
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
};
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
var ZodEffects = class extends ZodType {
  static {
    __name(this, "ZodEffects");
  }
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: /* @__PURE__ */ __name((arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      }, "addIssue"),
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = /* @__PURE__ */ __name((acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      }, "executeRefinement");
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
};
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
var ZodOptional = class extends ZodType {
  static {
    __name(this, "ZodOptional");
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
var ZodNullable = class extends ZodType {
  static {
    __name(this, "ZodNullable");
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
var ZodDefault = class extends ZodType {
  static {
    __name(this, "ZodDefault");
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
};
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
var ZodCatch = class extends ZodType {
  static {
    __name(this, "ZodCatch");
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
};
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
var ZodNaN = class extends ZodType {
  static {
    __name(this, "ZodNaN");
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
};
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
var BRAND = /* @__PURE__ */ Symbol("zod_brand");
var ZodBranded = class extends ZodType {
  static {
    __name(this, "ZodBranded");
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
};
var ZodPipeline = class _ZodPipeline extends ZodType {
  static {
    __name(this, "ZodPipeline");
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = /* @__PURE__ */ __name(async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      }, "handleAsync");
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new _ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
};
var ZodReadonly = class extends ZodType {
  static {
    __name(this, "ZodReadonly");
  }
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = /* @__PURE__ */ __name((data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    }, "freeze");
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
};
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
function cleanParams(params, data) {
  const p = typeof params === "function" ? params(data) : typeof params === "string" ? { message: params } : params;
  const p2 = typeof p === "string" ? { message: p } : p;
  return p2;
}
__name(cleanParams, "cleanParams");
function custom(check, _params = {}, fatal) {
  if (check)
    return ZodAny.create().superRefine((data, ctx) => {
      const r = check(data);
      if (r instanceof Promise) {
        return r.then((r2) => {
          if (!r2) {
            const params = cleanParams(_params, data);
            const _fatal = params.fatal ?? fatal ?? true;
            ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
          }
        });
      }
      if (!r) {
        const params = cleanParams(_params, data);
        const _fatal = params.fatal ?? fatal ?? true;
        ctx.addIssue({ code: "custom", ...params, fatal: _fatal });
      }
      return;
    });
  return ZodAny.create();
}
__name(custom, "custom");
var late = {
  object: ZodObject.lazycreate
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
var instanceOfType = /* @__PURE__ */ __name((cls, params = {
  message: `Input not instance of ${cls.name}`
}) => custom((data) => data instanceof cls, params), "instanceOfType");
var stringType = ZodString.create;
var numberType = ZodNumber.create;
var nanType = ZodNaN.create;
var bigIntType = ZodBigInt.create;
var booleanType = ZodBoolean.create;
var dateType = ZodDate.create;
var symbolType = ZodSymbol.create;
var undefinedType = ZodUndefined.create;
var nullType = ZodNull.create;
var anyType = ZodAny.create;
var unknownType = ZodUnknown.create;
var neverType = ZodNever.create;
var voidType = ZodVoid.create;
var arrayType = ZodArray.create;
var objectType = ZodObject.create;
var strictObjectType = ZodObject.strictCreate;
var unionType = ZodUnion.create;
var discriminatedUnionType = ZodDiscriminatedUnion.create;
var intersectionType = ZodIntersection.create;
var tupleType = ZodTuple.create;
var recordType = ZodRecord.create;
var mapType = ZodMap.create;
var setType = ZodSet.create;
var functionType = ZodFunction.create;
var lazyType = ZodLazy.create;
var literalType = ZodLiteral.create;
var enumType = ZodEnum.create;
var nativeEnumType = ZodNativeEnum.create;
var promiseType = ZodPromise.create;
var effectsType = ZodEffects.create;
var optionalType = ZodOptional.create;
var nullableType = ZodNullable.create;
var preprocessType = ZodEffects.createWithPreprocess;
var pipelineType = ZodPipeline.create;
var ostring = /* @__PURE__ */ __name(() => stringType().optional(), "ostring");
var onumber = /* @__PURE__ */ __name(() => numberType().optional(), "onumber");
var oboolean = /* @__PURE__ */ __name(() => booleanType().optional(), "oboolean");
var coerce = {
  string: /* @__PURE__ */ __name(((arg) => ZodString.create({ ...arg, coerce: true })), "string"),
  number: /* @__PURE__ */ __name(((arg) => ZodNumber.create({ ...arg, coerce: true })), "number"),
  boolean: /* @__PURE__ */ __name(((arg) => ZodBoolean.create({
    ...arg,
    coerce: true
  })), "boolean"),
  bigint: /* @__PURE__ */ __name(((arg) => ZodBigInt.create({ ...arg, coerce: true })), "bigint"),
  date: /* @__PURE__ */ __name(((arg) => ZodDate.create({ ...arg, coerce: true })), "date")
};
var NEVER = INVALID;

// ../shared/src/schemas.ts
var usernameSchema = external_exports.string().trim().toLowerCase().min(USERNAME.min, `Username must be at least ${USERNAME.min} characters`).max(USERNAME.max, `Username must be at most ${USERNAME.max} characters`).regex(USERNAME.pattern, "Usernames may only contain a-z, 0-9, dot and underscore").refine((v) => !USERNAME.reserved.includes(v), "That username is reserved");
var emailSchema = external_exports.string().trim().toLowerCase().min(3).max(254).email("Enter a valid email address");
var passwordSchema = external_exports.string().min(PASSWORD.min, `Password must be at least ${PASSWORD.min} characters`).max(PASSWORD.max);
var displayNameSchema = external_exports.string().trim().min(1, "Name is required").max(80);
var bioSchema = external_exports.string().trim().max(300, "Bio must be 300 characters or fewer");
var websiteSchema = external_exports.union([external_exports.literal(""), external_exports.string().trim().max(200)]).refine(
  (v) => v === "" || /^https?:\/\/[^\s]+\.[^\s]+$/.test(v),
  "Website must start with http:// or https://"
);
var captionSchema = external_exports.string().trim().max(2200, "Caption is too long");
var cursorSchema = external_exports.string().max(200).optional();
var limitSchema = external_exports.coerce.number().int().min(1).max(PAGE_SIZE.max).default(PAGE_SIZE.default);
var idSchema = external_exports.string().min(1).max(64);
var locationSchema = external_exports.string().trim().max(120);
var registerSchema = external_exports.object({
  fullName: displayNameSchema,
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: external_exports.string(),
  acceptTerms: external_exports.literal(true, {
    errorMap: /* @__PURE__ */ __name(() => ({ message: "You must accept the terms to continue" }), "errorMap")
  })
}).refine((d) => d.password === d.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match"
});
var loginSchema = external_exports.object({
  identifier: external_exports.string().trim().min(3, "Enter your email or username").max(254),
  password: external_exports.string().min(1, "Enter your password"),
  remember: external_exports.boolean().optional().default(false)
});
var changePasswordSchema = external_exports.object({
  currentPassword: external_exports.string().min(1),
  newPassword: passwordSchema,
  confirmPassword: external_exports.string()
}).refine((d) => d.newPassword === d.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match"
});
var forgotPasswordSchema = external_exports.object({ email: emailSchema });
var resetPasswordSchema = external_exports.object({
  token: external_exports.string().min(20).max(200),
  password: passwordSchema,
  confirmPassword: external_exports.string()
}).refine((d) => d.password === d.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match"
});
var checkUsernameSchema = external_exports.object({ username: usernameSchema });
var updateProfileSchema = external_exports.object({
  fullName: displayNameSchema.optional(),
  username: usernameSchema.optional(),
  bio: bioSchema.optional(),
  website: websiteSchema.optional(),
  avatarMediaId: idSchema.nullish(),
  coverMediaId: idSchema.nullish()
});
var updateSettingsSchema = external_exports.object({
  isPrivate: external_exports.boolean().optional(),
  theme: external_exports.enum(["light", "dark", "system"]).optional(),
  notifyLikes: external_exports.boolean().optional(),
  notifyComments: external_exports.boolean().optional(),
  notifyFollows: external_exports.boolean().optional(),
  notifyMessages: external_exports.boolean().optional(),
  storyVisibility: external_exports.enum(["everyone", "followers", "close_friends"]).optional()
});
var deleteAccountSchema = external_exports.object({ password: external_exports.string().min(1) });
var createPostSchema = external_exports.object({
  caption: captionSchema.optional().default(""),
  location: locationSchema.optional(),
  mediaIds: external_exports.array(idSchema).max(10),
  mediaAlt: external_exports.array(external_exports.string().trim().max(240).nullable()).max(10).optional(),
  visibility: external_exports.enum(["public", "followers", "private"]).optional().default("public"),
  textBg: external_exports.string().regex(/^#[0-9a-fA-F]{6}$/).nullish(),
  textColor: external_exports.string().regex(/^#[0-9a-fA-F]{6}$/).nullish(),
  musicId: external_exports.string().trim().max(64).optional()
}).refine((input) => input.mediaIds.length > 0 || input.caption.trim().length > 0, { message: "Add media or write a caption" });
var updatePostSchema = external_exports.object({
  caption: captionSchema.optional(),
  location: locationSchema.optional()
});
var createCommentSchema = external_exports.object({
  body: external_exports.string().trim().min(1, "Write something first").max(1e3),
  parentId: idSchema.optional()
});
var createReelSchema = external_exports.object({
  caption: captionSchema.optional().default(""),
  mediaId: idSchema,
  audioTitle: external_exports.string().trim().max(120).optional(),
  musicId: external_exports.string().trim().max(64).optional()
});
var storyLayerId = external_exports.string().regex(/^[a-zA-Z0-9_-]{1,40}$/);
var storyHex = external_exports.string().regex(/^#[a-f0-9]{6}$/i);
var storyPosition = external_exports.number().min(0).max(1);
var storyLayerSchema = external_exports.object({
  id: storyLayerId,
  kind: external_exports.enum(["text", "emoji", "sticker", "image", "draw", "poll", "question", "quiz", "slider", "countdown", "mention", "hashtag", "link", "location"]),
  x: storyPosition, y: storyPosition,
  scale: external_exports.number().min(.25).max(4),
  rotation: external_exports.number().min(-180).max(180),
  text: external_exports.string().trim().max(200).optional(),
  color: storyHex.optional(),
  mediaId: idSchema.optional(),
  animated: external_exports.boolean().optional(),
  hidden: external_exports.boolean().optional(),
  font: external_exports.enum(["Classic","Modern","Bold","Typewriter","Neon","Handwritten"]).optional(),
  align: external_exports.enum(["left","center","right"]).optional(),
  textBackground: storyHex.optional(),
  spacing: external_exports.number().int().min(0).max(8).optional(),
  outline: external_exports.boolean().optional(),
  shadow: external_exports.boolean().optional(),
  entrance: external_exports.boolean().optional(),
  brush: external_exports.enum(["Brush","Pencil","Highlighter","Neon"]).optional(),
  thickness: external_exports.number().int().min(1).max(18).optional(),
  points: external_exports.array(external_exports.tuple([storyPosition, storyPosition])).min(2).max(160).optional(),
  options: external_exports.array(external_exports.string().trim().min(1).max(80)).min(2).max(4).optional(),
  correct: external_exports.number().int().min(0).max(3).optional(),
  endsAt: external_exports.number().int().positive().optional(),
  url: external_exports.string().max(600).url().refine((url) => /^https?:\/\//i.test(url)).optional()
}).refine((layer) => {
  if (layer.kind === "image") return !!layer.mediaId;
  if (layer.kind === "draw") return !!layer.points;
  if (!layer.text) return false;
  if (layer.kind === "poll") return !!layer.options;
  if (layer.kind === "quiz") return layer.correct != null && layer.correct < (layer.options?.length ?? 0);
  if (layer.kind === "countdown") return !!layer.endsAt;
  if (layer.kind === "link") return !!layer.url;
  if (layer.kind === "mention") return /^[a-z0-9_.]{1,32}$/i.test(layer.text);
  return true;
}, "Invalid story element");
var storyOverlaySchema = external_exports.object({
  text: external_exports.string().max(200).optional(),
  x: external_exports.number().min(0).max(1).optional(),
  y: external_exports.number().min(0).max(1).optional(),
  color: external_exports.string().max(24).optional(),
  size: external_exports.number().min(0.5).max(4).optional(),
  scene: external_exports.object({
    layers: external_exports.array(storyLayerSchema).max(30).refine((layers) => new Set(layers.map((layer) => layer.id)).size === layers.length),
    background: storyHex,
    media: external_exports.object({
      fit: external_exports.enum(["cover", "contain"]),
      rotation: external_exports.number().int().min(0).max(270).multipleOf(90),
      zoom: external_exports.number().min(1).max(3),
      filter: external_exports.enum(["Normal","Warm","Sunlit","Retro Film","Black & White","Cinematic","Vintage","Cool","Soft Glow","Portrait"]).optional(),
      x: storyPosition, y: storyPosition
    }).nullable()
  }).optional()
});
var createStorySchema = external_exports.object({
  circleId: idSchema.optional(),
  groupId: idSchema.optional(),
  mediaId: idSchema,
  caption: captionSchema.optional(),
  overlay: storyOverlaySchema.optional(),
  audience: external_exports.enum(["default", "followers", "private"]).optional()
});
var highlightSchema = external_exports.object({
  title: external_exports.string().trim().min(1).max(40),
  coverMediaId: idSchema.nullish(),
  storyIds: external_exports.array(idSchema).max(50).optional()
});
var sendMessageSchema = external_exports.object({
  announcement: external_exports.boolean().optional(),
  body: external_exports.string().trim().max(4e3).optional(),
  mediaId: idSchema.optional(),
  /** The story this message replies to or shares. */
  storyId: idSchema.optional(),
  storyReply: external_exports.boolean().optional(),
  storyReaction: external_exports.boolean().optional(),
  storyAttachmentId: idSchema.optional(),
  clientId: external_exports.string().max(64).optional()
}).refine(
  (d) => d.body && d.body.length > 0 || d.mediaId || d.storyId,
  "Message cannot be empty"
);
var createConversationSchema = external_exports.object({
  participantIds: external_exports.array(idSchema).min(1).max(20)
});
var startConversationSchema = external_exports.object({
  userId: idSchema
});
var messageQuerySchema = external_exports.object({
  before: cursorSchema,
  limit: limitSchema
});
var createUploadSchema = external_exports.object({
  filename: external_exports.string().min(1).max(255),
  contentType: external_exports.string().min(3).max(120),
  size: external_exports.number().int().positive(),
  kind: external_exports.enum(["image", "video", "avatar"])
});
var searchQuerySchema = external_exports.object({
  q: external_exports.string().trim().max(100).default(""),
  type: external_exports.enum(["all", "users", "posts", "reels"]).default("all"),
  cursor: cursorSchema,
  limit: limitSchema
});
var feedQuerySchema = external_exports.object({
  cursor: cursorSchema,
  limit: limitSchema,
  mode: external_exports.enum(["following", "recommended", "all", "home", "home_following", "rotate", "rotate_following"]).default("following")
});
var verificationRequestSchema = external_exports.object({
  reason: external_exports.string().trim().min(10, "Tell us a little about your account").max(500),
  links: external_exports.string().trim().max(300).optional().default("")
});
var verificationReviewSchema = external_exports.object({
  note: external_exports.string().trim().max(300).optional()
});
var reportSchema = external_exports.object({
  targetType: external_exports.enum(["post", "comment", "reel", "user", "message", "story"]),
  targetId: idSchema,
  reason: external_exports.enum(["spam", "nudity", "harassment", "violence", "hate", "misinformation", "other"]),
  details: external_exports.string().trim().max(500).optional()
});

// src/lib/errors.ts
var AppError = class extends Error {
  static {
    __name(this, "AppError");
  }
  status;
  code;
  fields;
  constructor(status, code, message, fields) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    if (fields) this.fields = fields;
  }
};
var badRequest = /* @__PURE__ */ __name((m = "Bad request", f) => new AppError(400, API_ERROR_CODES.BAD_REQUEST, m, f), "badRequest");
var validationError = /* @__PURE__ */ __name((f, m = "Please check the form") => new AppError(422, API_ERROR_CODES.VALIDATION, m, f), "validationError");
var unauthorized = /* @__PURE__ */ __name((m = "You need to sign in") => new AppError(401, API_ERROR_CODES.UNAUTHORIZED, m), "unauthorized");
var forbidden = /* @__PURE__ */ __name((m = "You are not allowed to do that") => new AppError(403, API_ERROR_CODES.FORBIDDEN, m), "forbidden");
var notFound = /* @__PURE__ */ __name((m = "Not found") => new AppError(404, API_ERROR_CODES.NOT_FOUND, m), "notFound");
var conflict = /* @__PURE__ */ __name((m = "That already exists", f) => new AppError(409, API_ERROR_CODES.CONFLICT, m, f), "conflict");
var tooLarge = /* @__PURE__ */ __name((m = "File is too large") => new AppError(413, API_ERROR_CODES.PAYLOAD_TOO_LARGE, m), "tooLarge");
var rateLimited = /* @__PURE__ */ __name((m = "Too many attempts. Please wait and try again.") => new AppError(429, API_ERROR_CODES.RATE_LIMITED, m), "rateLimited");

// src/lib/ids.ts
var CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function newId(at = Date.now()) {
  let timePart = "";
  let t = at;
  for (let i = 0; i < 10; i++) {
    timePart = CROCKFORD[t % 32] + timePart;
    t = Math.floor(t / 32);
  }
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  let randPart = "";
  for (let i = 0; i < 16; i++) {
    randPart += CROCKFORD[bytes[i % 10] % 32];
  }
  return timePart + randPart;
}
__name(newId, "newId");
var lastId = "";
function nextId() {
  let candidate = newId();
  while (candidate === lastId) candidate = newId();
  lastId = candidate;
  return candidate;
}
__name(nextId, "nextId");

// ../node_modules/drizzle-orm/entity.js
var entityKind = /* @__PURE__ */ Symbol.for("drizzle:entityKind");
function is(value, type) {
  if (!value || typeof value !== "object") {
    return false;
  }
  if (value instanceof type) {
    return true;
  }
  if (!Object.prototype.hasOwnProperty.call(type, entityKind)) {
    throw new Error(
      `Class "${type.name ?? "<unknown>"}" doesn't look like a Drizzle entity. If this is incorrect and the class is provided by Drizzle, please report this as a bug.`
    );
  }
  let cls = Object.getPrototypeOf(value).constructor;
  if (cls) {
    while (cls) {
      if (entityKind in cls && cls[entityKind] === type[entityKind]) {
        return true;
      }
      cls = Object.getPrototypeOf(cls);
    }
  }
  return false;
}
__name(is, "is");

// ../node_modules/drizzle-orm/column.js
var Column = class {
  static {
    __name(this, "Column");
  }
  constructor(table3, config2) {
    this.table = table3;
    this.config = config2;
    this.name = config2.name;
    this.keyAsName = config2.keyAsName;
    this.notNull = config2.notNull;
    this.default = config2.default;
    this.defaultFn = config2.defaultFn;
    this.onUpdateFn = config2.onUpdateFn;
    this.hasDefault = config2.hasDefault;
    this.primary = config2.primaryKey;
    this.isUnique = config2.isUnique;
    this.uniqueName = config2.uniqueName;
    this.uniqueType = config2.uniqueType;
    this.dataType = config2.dataType;
    this.columnType = config2.columnType;
    this.generated = config2.generated;
    this.generatedIdentity = config2.generatedIdentity;
  }
  static [entityKind] = "Column";
  name;
  keyAsName;
  primary;
  notNull;
  default;
  defaultFn;
  onUpdateFn;
  hasDefault;
  isUnique;
  uniqueName;
  uniqueType;
  dataType;
  columnType;
  enumValues = void 0;
  generated = void 0;
  generatedIdentity = void 0;
  config;
  mapFromDriverValue(value) {
    return value;
  }
  mapToDriverValue(value) {
    return value;
  }
  // ** @internal */
  shouldDisableInsert() {
    return this.config.generated !== void 0 && this.config.generated.type !== "byDefault";
  }
};

// ../node_modules/drizzle-orm/column-builder.js
var ColumnBuilder = class {
  static {
    __name(this, "ColumnBuilder");
  }
  static [entityKind] = "ColumnBuilder";
  config;
  constructor(name, dataType, columnType) {
    this.config = {
      name,
      keyAsName: name === "",
      notNull: false,
      default: void 0,
      hasDefault: false,
      primaryKey: false,
      isUnique: false,
      uniqueName: void 0,
      uniqueType: void 0,
      dataType,
      columnType,
      generated: void 0
    };
  }
  /**
   * Changes the data type of the column. Commonly used with `json` columns. Also, useful for branded types.
   *
   * @example
   * ```ts
   * const users = pgTable('users', {
   * 	id: integer('id').$type<UserId>().primaryKey(),
   * 	details: json('details').$type<UserDetails>().notNull(),
   * });
   * ```
   */
  $type() {
    return this;
  }
  /**
   * Adds a `not null` clause to the column definition.
   *
   * Affects the `select` model of the table - columns *without* `not null` will be nullable on select.
   */
  notNull() {
    this.config.notNull = true;
    return this;
  }
  /**
   * Adds a `default <value>` clause to the column definition.
   *
   * Affects the `insert` model of the table - columns *with* `default` are optional on insert.
   *
   * If you need to set a dynamic default value, use {@link $defaultFn} instead.
   */
  default(value) {
    this.config.default = value;
    this.config.hasDefault = true;
    return this;
  }
  /**
   * Adds a dynamic default value to the column.
   * The function will be called when the row is inserted, and the returned value will be used as the column value.
   *
   * **Note:** This value does not affect the `drizzle-kit` behavior, it is only used at runtime in `drizzle-orm`.
   */
  $defaultFn(fn) {
    this.config.defaultFn = fn;
    this.config.hasDefault = true;
    return this;
  }
  /**
   * Alias for {@link $defaultFn}.
   */
  $default = this.$defaultFn;
  /**
   * Adds a dynamic update value to the column.
   * The function will be called when the row is updated, and the returned value will be used as the column value if none is provided.
   * If no `default` (or `$defaultFn`) value is provided, the function will be called when the row is inserted as well, and the returned value will be used as the column value.
   *
   * **Note:** This value does not affect the `drizzle-kit` behavior, it is only used at runtime in `drizzle-orm`.
   */
  $onUpdateFn(fn) {
    this.config.onUpdateFn = fn;
    this.config.hasDefault = true;
    return this;
  }
  /**
   * Alias for {@link $onUpdateFn}.
   */
  $onUpdate = this.$onUpdateFn;
  /**
   * Adds a `primary key` clause to the column definition. This implicitly makes the column `not null`.
   *
   * In SQLite, `integer primary key` implicitly makes the column auto-incrementing.
   */
  primaryKey() {
    this.config.primaryKey = true;
    this.config.notNull = true;
    return this;
  }
  /** @internal Sets the name of the column to the key within the table definition if a name was not given. */
  setName(name) {
    if (this.config.name !== "") return;
    this.config.name = name;
  }
};

// ../node_modules/drizzle-orm/table.utils.js
var TableName = /* @__PURE__ */ Symbol.for("drizzle:Name");

// ../node_modules/drizzle-orm/pg-core/foreign-keys.js
var ForeignKeyBuilder = class {
  static {
    __name(this, "ForeignKeyBuilder");
  }
  static [entityKind] = "PgForeignKeyBuilder";
  /** @internal */
  reference;
  /** @internal */
  _onUpdate = "no action";
  /** @internal */
  _onDelete = "no action";
  constructor(config2, actions) {
    this.reference = () => {
      const { name, columns: columns2, foreignColumns } = config2();
      return { name, columns: columns2, foreignTable: foreignColumns[0].table, foreignColumns };
    };
    if (actions) {
      this._onUpdate = actions.onUpdate;
      this._onDelete = actions.onDelete;
    }
  }
  onUpdate(action) {
    this._onUpdate = action === void 0 ? "no action" : action;
    return this;
  }
  onDelete(action) {
    this._onDelete = action === void 0 ? "no action" : action;
    return this;
  }
  /** @internal */
  build(table3) {
    return new ForeignKey(table3, this);
  }
};
var ForeignKey = class {
  static {
    __name(this, "ForeignKey");
  }
  constructor(table3, builder) {
    this.table = table3;
    this.reference = builder.reference;
    this.onUpdate = builder._onUpdate;
    this.onDelete = builder._onDelete;
  }
  static [entityKind] = "PgForeignKey";
  reference;
  onUpdate;
  onDelete;
  getName() {
    const { name, columns: columns2, foreignColumns } = this.reference();
    const columnNames = columns2.map((column) => column.name);
    const foreignColumnNames = foreignColumns.map((column) => column.name);
    const chunks = [
      this.table[TableName],
      ...columnNames,
      foreignColumns[0].table[TableName],
      ...foreignColumnNames
    ];
    return name ?? `${chunks.join("_")}_fk`;
  }
};

// ../node_modules/drizzle-orm/tracing-utils.js
function iife(fn, ...args) {
  return fn(...args);
}
__name(iife, "iife");

// ../node_modules/drizzle-orm/pg-core/unique-constraint.js
function uniqueKeyName(table3, columns2) {
  return `${table3[TableName]}_${columns2.join("_")}_unique`;
}
__name(uniqueKeyName, "uniqueKeyName");
var UniqueConstraintBuilder = class {
  static {
    __name(this, "UniqueConstraintBuilder");
  }
  constructor(columns2, name) {
    this.name = name;
    this.columns = columns2;
  }
  static [entityKind] = "PgUniqueConstraintBuilder";
  /** @internal */
  columns;
  /** @internal */
  nullsNotDistinctConfig = false;
  nullsNotDistinct() {
    this.nullsNotDistinctConfig = true;
    return this;
  }
  /** @internal */
  build(table3) {
    return new UniqueConstraint(table3, this.columns, this.nullsNotDistinctConfig, this.name);
  }
};
var UniqueOnConstraintBuilder = class {
  static {
    __name(this, "UniqueOnConstraintBuilder");
  }
  static [entityKind] = "PgUniqueOnConstraintBuilder";
  /** @internal */
  name;
  constructor(name) {
    this.name = name;
  }
  on(...columns2) {
    return new UniqueConstraintBuilder(columns2, this.name);
  }
};
var UniqueConstraint = class {
  static {
    __name(this, "UniqueConstraint");
  }
  constructor(table3, columns2, nullsNotDistinct, name) {
    this.table = table3;
    this.columns = columns2;
    this.name = name ?? uniqueKeyName(this.table, this.columns.map((column) => column.name));
    this.nullsNotDistinct = nullsNotDistinct;
  }
  static [entityKind] = "PgUniqueConstraint";
  columns;
  name;
  nullsNotDistinct = false;
  getName() {
    return this.name;
  }
};

// ../node_modules/drizzle-orm/pg-core/utils/array.js
function parsePgArrayValue(arrayString, startFrom, inQuotes) {
  for (let i = startFrom; i < arrayString.length; i++) {
    const char = arrayString[i];
    if (char === "\\") {
      i++;
      continue;
    }
    if (char === '"') {
      return [arrayString.slice(startFrom, i).replace(/\\/g, ""), i + 1];
    }
    if (inQuotes) {
      continue;
    }
    if (char === "," || char === "}") {
      return [arrayString.slice(startFrom, i).replace(/\\/g, ""), i];
    }
  }
  return [arrayString.slice(startFrom).replace(/\\/g, ""), arrayString.length];
}
__name(parsePgArrayValue, "parsePgArrayValue");
function parsePgNestedArray(arrayString, startFrom = 0) {
  const result = [];
  let i = startFrom;
  let lastCharIsComma = false;
  while (i < arrayString.length) {
    const char = arrayString[i];
    if (char === ",") {
      if (lastCharIsComma || i === startFrom) {
        result.push("");
      }
      lastCharIsComma = true;
      i++;
      continue;
    }
    lastCharIsComma = false;
    if (char === "\\") {
      i += 2;
      continue;
    }
    if (char === '"') {
      const [value2, startFrom2] = parsePgArrayValue(arrayString, i + 1, true);
      result.push(value2);
      i = startFrom2;
      continue;
    }
    if (char === "}") {
      return [result, i + 1];
    }
    if (char === "{") {
      const [value2, startFrom2] = parsePgNestedArray(arrayString, i + 1);
      result.push(value2);
      i = startFrom2;
      continue;
    }
    const [value, newStartFrom] = parsePgArrayValue(arrayString, i, false);
    result.push(value);
    i = newStartFrom;
  }
  return [result, i];
}
__name(parsePgNestedArray, "parsePgNestedArray");
function parsePgArray(arrayString) {
  const [result] = parsePgNestedArray(arrayString, 1);
  return result;
}
__name(parsePgArray, "parsePgArray");
function makePgArray(array) {
  return `{${array.map((item) => {
    if (Array.isArray(item)) {
      return makePgArray(item);
    }
    if (typeof item === "string") {
      return `"${item.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    }
    return `${item}`;
  }).join(",")}}`;
}
__name(makePgArray, "makePgArray");

// ../node_modules/drizzle-orm/pg-core/columns/common.js
var PgColumnBuilder = class extends ColumnBuilder {
  static {
    __name(this, "PgColumnBuilder");
  }
  foreignKeyConfigs = [];
  static [entityKind] = "PgColumnBuilder";
  array(size) {
    return new PgArrayBuilder(this.config.name, this, size);
  }
  references(ref2, actions = {}) {
    this.foreignKeyConfigs.push({ ref: ref2, actions });
    return this;
  }
  unique(name, config2) {
    this.config.isUnique = true;
    this.config.uniqueName = name;
    this.config.uniqueType = config2?.nulls;
    return this;
  }
  generatedAlwaysAs(as) {
    this.config.generated = {
      as,
      type: "always",
      mode: "stored"
    };
    return this;
  }
  /** @internal */
  buildForeignKeys(column, table3) {
    return this.foreignKeyConfigs.map(({ ref: ref2, actions }) => {
      return iife(
        (ref22, actions2) => {
          const builder = new ForeignKeyBuilder(() => {
            const foreignColumn = ref22();
            return { columns: [column], foreignColumns: [foreignColumn] };
          });
          if (actions2.onUpdate) {
            builder.onUpdate(actions2.onUpdate);
          }
          if (actions2.onDelete) {
            builder.onDelete(actions2.onDelete);
          }
          return builder.build(table3);
        },
        ref2,
        actions
      );
    });
  }
  /** @internal */
  buildExtraConfigColumn(table3) {
    return new ExtraConfigColumn(table3, this.config);
  }
};
var PgColumn = class extends Column {
  static {
    __name(this, "PgColumn");
  }
  constructor(table3, config2) {
    if (!config2.uniqueName) {
      config2.uniqueName = uniqueKeyName(table3, [config2.name]);
    }
    super(table3, config2);
    this.table = table3;
  }
  static [entityKind] = "PgColumn";
};
var ExtraConfigColumn = class extends PgColumn {
  static {
    __name(this, "ExtraConfigColumn");
  }
  static [entityKind] = "ExtraConfigColumn";
  getSQLType() {
    return this.getSQLType();
  }
  indexConfig = {
    order: this.config.order ?? "asc",
    nulls: this.config.nulls ?? "last",
    opClass: this.config.opClass
  };
  defaultConfig = {
    order: "asc",
    nulls: "last",
    opClass: void 0
  };
  asc() {
    this.indexConfig.order = "asc";
    return this;
  }
  desc() {
    this.indexConfig.order = "desc";
    return this;
  }
  nullsFirst() {
    this.indexConfig.nulls = "first";
    return this;
  }
  nullsLast() {
    this.indexConfig.nulls = "last";
    return this;
  }
  /**
   * ### PostgreSQL documentation quote
   *
   * > An operator class with optional parameters can be specified for each column of an index.
   * The operator class identifies the operators to be used by the index for that column.
   * For example, a B-tree index on four-byte integers would use the int4_ops class;
   * this operator class includes comparison functions for four-byte integers.
   * In practice the default operator class for the column's data type is usually sufficient.
   * The main point of having operator classes is that for some data types, there could be more than one meaningful ordering.
   * For example, we might want to sort a complex-number data type either by absolute value or by real part.
   * We could do this by defining two operator classes for the data type and then selecting the proper class when creating an index.
   * More information about operator classes check:
   *
   * ### Useful links
   * https://www.postgresql.org/docs/current/sql-createindex.html
   *
   * https://www.postgresql.org/docs/current/indexes-opclass.html
   *
   * https://www.postgresql.org/docs/current/xindex.html
   *
   * ### Additional types
   * If you have the `pg_vector` extension installed in your database, you can use the
   * `vector_l2_ops`, `vector_ip_ops`, `vector_cosine_ops`, `vector_l1_ops`, `bit_hamming_ops`, `bit_jaccard_ops`, `halfvec_l2_ops`, `sparsevec_l2_ops` options, which are predefined types.
   *
   * **You can always specify any string you want in the operator class, in case Drizzle doesn't have it natively in its types**
   *
   * @param opClass
   * @returns
   */
  op(opClass) {
    this.indexConfig.opClass = opClass;
    return this;
  }
};
var IndexedColumn = class {
  static {
    __name(this, "IndexedColumn");
  }
  static [entityKind] = "IndexedColumn";
  constructor(name, keyAsName, type, indexConfig) {
    this.name = name;
    this.keyAsName = keyAsName;
    this.type = type;
    this.indexConfig = indexConfig;
  }
  name;
  keyAsName;
  type;
  indexConfig;
};
var PgArrayBuilder = class extends PgColumnBuilder {
  static {
    __name(this, "PgArrayBuilder");
  }
  static [entityKind] = "PgArrayBuilder";
  constructor(name, baseBuilder, size) {
    super(name, "array", "PgArray");
    this.config.baseBuilder = baseBuilder;
    this.config.size = size;
  }
  /** @internal */
  build(table3) {
    const baseColumn = this.config.baseBuilder.build(table3);
    return new PgArray(
      table3,
      this.config,
      baseColumn
    );
  }
};
var PgArray = class _PgArray extends PgColumn {
  static {
    __name(this, "PgArray");
  }
  constructor(table3, config2, baseColumn, range) {
    super(table3, config2);
    this.baseColumn = baseColumn;
    this.range = range;
    this.size = config2.size;
  }
  size;
  static [entityKind] = "PgArray";
  getSQLType() {
    return `${this.baseColumn.getSQLType()}[${typeof this.size === "number" ? this.size : ""}]`;
  }
  mapFromDriverValue(value) {
    if (typeof value === "string") {
      value = parsePgArray(value);
    }
    return value.map((v) => this.baseColumn.mapFromDriverValue(v));
  }
  mapToDriverValue(value, isNestedArray = false) {
    const a = value.map(
      (v) => v === null ? null : is(this.baseColumn, _PgArray) ? this.baseColumn.mapToDriverValue(v, true) : this.baseColumn.mapToDriverValue(v)
    );
    if (isNestedArray) return a;
    return makePgArray(a);
  }
};

// ../node_modules/drizzle-orm/pg-core/columns/enum.js
var PgEnumObjectColumnBuilder = class extends PgColumnBuilder {
  static {
    __name(this, "PgEnumObjectColumnBuilder");
  }
  static [entityKind] = "PgEnumObjectColumnBuilder";
  constructor(name, enumInstance) {
    super(name, "string", "PgEnumObjectColumn");
    this.config.enum = enumInstance;
  }
  /** @internal */
  build(table3) {
    return new PgEnumObjectColumn(
      table3,
      this.config
    );
  }
};
var PgEnumObjectColumn = class extends PgColumn {
  static {
    __name(this, "PgEnumObjectColumn");
  }
  static [entityKind] = "PgEnumObjectColumn";
  enum;
  enumValues = this.config.enum.enumValues;
  constructor(table3, config2) {
    super(table3, config2);
    this.enum = config2.enum;
  }
  getSQLType() {
    return this.enum.enumName;
  }
};
var isPgEnumSym = /* @__PURE__ */ Symbol.for("drizzle:isPgEnum");
function isPgEnum(obj) {
  return !!obj && typeof obj === "function" && isPgEnumSym in obj && obj[isPgEnumSym] === true;
}
__name(isPgEnum, "isPgEnum");
var PgEnumColumnBuilder = class extends PgColumnBuilder {
  static {
    __name(this, "PgEnumColumnBuilder");
  }
  static [entityKind] = "PgEnumColumnBuilder";
  constructor(name, enumInstance) {
    super(name, "string", "PgEnumColumn");
    this.config.enum = enumInstance;
  }
  /** @internal */
  build(table3) {
    return new PgEnumColumn(
      table3,
      this.config
    );
  }
};
var PgEnumColumn = class extends PgColumn {
  static {
    __name(this, "PgEnumColumn");
  }
  static [entityKind] = "PgEnumColumn";
  enum = this.config.enum;
  enumValues = this.config.enum.enumValues;
  constructor(table3, config2) {
    super(table3, config2);
    this.enum = config2.enum;
  }
  getSQLType() {
    return this.enum.enumName;
  }
};

// ../node_modules/drizzle-orm/subquery.js
var Subquery = class {
  static {
    __name(this, "Subquery");
  }
  static [entityKind] = "Subquery";
  constructor(sql2, fields, alias, isWith = false, usedTables = []) {
    this._ = {
      brand: "Subquery",
      sql: sql2,
      selectedFields: fields,
      alias,
      isWith,
      usedTables
    };
  }
  // getSQL(): SQL<unknown> {
  // 	return new SQL([this]);
  // }
};
var WithSubquery = class extends Subquery {
  static {
    __name(this, "WithSubquery");
  }
  static [entityKind] = "WithSubquery";
};

// ../node_modules/drizzle-orm/version.js
var version2 = "0.45.4";

// ../node_modules/drizzle-orm/tracing.js
var otel;
var rawTracer;
var tracer = {
  startActiveSpan(name, fn) {
    if (!otel) {
      return fn();
    }
    if (!rawTracer) {
      rawTracer = otel.trace.getTracer("drizzle-orm", version2);
    }
    return iife(
      (otel2, rawTracer2) => rawTracer2.startActiveSpan(
        name,
        (span) => {
          try {
            return fn(span);
          } catch (e) {
            span.setStatus({
              code: otel2.SpanStatusCode.ERROR,
              message: e instanceof Error ? e.message : "Unknown error"
              // eslint-disable-line no-instanceof/no-instanceof
            });
            throw e;
          } finally {
            span.end();
          }
        }
      ),
      otel,
      rawTracer
    );
  }
};

// ../node_modules/drizzle-orm/view-common.js
var ViewBaseConfig = /* @__PURE__ */ Symbol.for("drizzle:ViewBaseConfig");

// ../node_modules/drizzle-orm/table.js
var Schema = /* @__PURE__ */ Symbol.for("drizzle:Schema");
var Columns = /* @__PURE__ */ Symbol.for("drizzle:Columns");
var ExtraConfigColumns = /* @__PURE__ */ Symbol.for("drizzle:ExtraConfigColumns");
var OriginalName = /* @__PURE__ */ Symbol.for("drizzle:OriginalName");
var BaseName = /* @__PURE__ */ Symbol.for("drizzle:BaseName");
var IsAlias = /* @__PURE__ */ Symbol.for("drizzle:IsAlias");
var ExtraConfigBuilder = /* @__PURE__ */ Symbol.for("drizzle:ExtraConfigBuilder");
var IsDrizzleTable = /* @__PURE__ */ Symbol.for("drizzle:IsDrizzleTable");
var Table = class {
  static {
    __name(this, "Table");
  }
  static [entityKind] = "Table";
  /** @internal */
  static Symbol = {
    Name: TableName,
    Schema,
    OriginalName,
    Columns,
    ExtraConfigColumns,
    BaseName,
    IsAlias,
    ExtraConfigBuilder
  };
  /**
   * @internal
   * Can be changed if the table is aliased.
   */
  [TableName];
  /**
   * @internal
   * Used to store the original name of the table, before any aliasing.
   */
  [OriginalName];
  /** @internal */
  [Schema];
  /** @internal */
  [Columns];
  /** @internal */
  [ExtraConfigColumns];
  /**
   *  @internal
   * Used to store the table name before the transformation via the `tableCreator` functions.
   */
  [BaseName];
  /** @internal */
  [IsAlias] = false;
  /** @internal */
  [IsDrizzleTable] = true;
  /** @internal */
  [ExtraConfigBuilder] = void 0;
  constructor(name, schema, baseName) {
    this[TableName] = this[OriginalName] = name;
    this[Schema] = schema;
    this[BaseName] = baseName;
  }
};
function getTableName(table3) {
  return table3[TableName];
}
__name(getTableName, "getTableName");
function getTableUniqueName(table3) {
  return `${table3[Schema] ?? "public"}.${table3[TableName]}`;
}
__name(getTableUniqueName, "getTableUniqueName");

// ../node_modules/drizzle-orm/sql/sql.js
var FakePrimitiveParam = class {
  static {
    __name(this, "FakePrimitiveParam");
  }
  static [entityKind] = "FakePrimitiveParam";
};
function isSQLWrapper(value) {
  return value !== null && value !== void 0 && typeof value.getSQL === "function";
}
__name(isSQLWrapper, "isSQLWrapper");
function mergeQueries(queries) {
  const result = { sql: "", params: [] };
  for (const query of queries) {
    result.sql += query.sql;
    result.params.push(...query.params);
    if (query.typings?.length) {
      if (!result.typings) {
        result.typings = [];
      }
      result.typings.push(...query.typings);
    }
  }
  return result;
}
__name(mergeQueries, "mergeQueries");
var StringChunk = class {
  static {
    __name(this, "StringChunk");
  }
  static [entityKind] = "StringChunk";
  value;
  constructor(value) {
    this.value = Array.isArray(value) ? value : [value];
  }
  getSQL() {
    return new SQL([this]);
  }
};
var SQL = class _SQL {
  static {
    __name(this, "SQL");
  }
  constructor(queryChunks) {
    this.queryChunks = queryChunks;
    for (const chunk of queryChunks) {
      if (is(chunk, Table)) {
        const schemaName = chunk[Table.Symbol.Schema];
        this.usedTables.push(
          schemaName === void 0 ? chunk[Table.Symbol.Name] : schemaName + "." + chunk[Table.Symbol.Name]
        );
      }
    }
  }
  static [entityKind] = "SQL";
  /** @internal */
  decoder = noopDecoder;
  shouldInlineParams = false;
  /** @internal */
  usedTables = [];
  append(query) {
    this.queryChunks.push(...query.queryChunks);
    return this;
  }
  toQuery(config2) {
    return tracer.startActiveSpan("drizzle.buildSQL", (span) => {
      const query = this.buildQueryFromSourceParams(this.queryChunks, config2);
      span?.setAttributes({
        "drizzle.query.text": query.sql,
        "drizzle.query.params": JSON.stringify(query.params)
      });
      return query;
    });
  }
  buildQueryFromSourceParams(chunks, _config) {
    const config2 = Object.assign({}, _config, {
      inlineParams: _config.inlineParams || this.shouldInlineParams,
      paramStartIndex: _config.paramStartIndex || { value: 0 }
    });
    const {
      casing,
      escapeName,
      escapeParam,
      prepareTyping,
      inlineParams,
      paramStartIndex
    } = config2;
    return mergeQueries(chunks.map((chunk) => {
      if (is(chunk, StringChunk)) {
        return { sql: chunk.value.join(""), params: [] };
      }
      if (is(chunk, Name)) {
        return { sql: escapeName(chunk.value), params: [] };
      }
      if (chunk === void 0) {
        return { sql: "", params: [] };
      }
      if (Array.isArray(chunk)) {
        const result = [new StringChunk("(")];
        for (const [i, p] of chunk.entries()) {
          result.push(p);
          if (i < chunk.length - 1) {
            result.push(new StringChunk(", "));
          }
        }
        result.push(new StringChunk(")"));
        return this.buildQueryFromSourceParams(result, config2);
      }
      if (is(chunk, _SQL)) {
        return this.buildQueryFromSourceParams(chunk.queryChunks, {
          ...config2,
          inlineParams: inlineParams || chunk.shouldInlineParams
        });
      }
      if (is(chunk, Table)) {
        const schemaName = chunk[Table.Symbol.Schema];
        const tableName = chunk[Table.Symbol.Name];
        return {
          sql: schemaName === void 0 || chunk[IsAlias] ? escapeName(tableName) : escapeName(schemaName) + "." + escapeName(tableName),
          params: []
        };
      }
      if (is(chunk, Column)) {
        const columnName = casing.getColumnCasing(chunk);
        if (_config.invokeSource === "indexes") {
          return { sql: escapeName(columnName), params: [] };
        }
        const schemaName = chunk.table[Table.Symbol.Schema];
        return {
          sql: chunk.table[IsAlias] || schemaName === void 0 ? escapeName(chunk.table[Table.Symbol.Name]) + "." + escapeName(columnName) : escapeName(schemaName) + "." + escapeName(chunk.table[Table.Symbol.Name]) + "." + escapeName(columnName),
          params: []
        };
      }
      if (is(chunk, View)) {
        const schemaName = chunk[ViewBaseConfig].schema;
        const viewName = chunk[ViewBaseConfig].name;
        return {
          sql: schemaName === void 0 || chunk[ViewBaseConfig].isAlias ? escapeName(viewName) : escapeName(schemaName) + "." + escapeName(viewName),
          params: []
        };
      }
      if (is(chunk, Param)) {
        if (is(chunk.value, Placeholder)) {
          return { sql: escapeParam(paramStartIndex.value++, chunk), params: [chunk], typings: ["none"] };
        }
        const mappedValue = chunk.value === null ? null : chunk.encoder.mapToDriverValue(chunk.value);
        if (is(mappedValue, _SQL)) {
          return this.buildQueryFromSourceParams([mappedValue], config2);
        }
        if (inlineParams) {
          return { sql: this.mapInlineParam(mappedValue, config2), params: [] };
        }
        let typings = ["none"];
        if (prepareTyping) {
          typings = [prepareTyping(chunk.encoder)];
        }
        return { sql: escapeParam(paramStartIndex.value++, mappedValue), params: [mappedValue], typings };
      }
      if (is(chunk, Placeholder)) {
        return { sql: escapeParam(paramStartIndex.value++, chunk), params: [chunk], typings: ["none"] };
      }
      if (is(chunk, _SQL.Aliased) && chunk.fieldAlias !== void 0) {
        return { sql: escapeName(chunk.fieldAlias), params: [] };
      }
      if (is(chunk, Subquery)) {
        if (chunk._.isWith) {
          return { sql: escapeName(chunk._.alias), params: [] };
        }
        return this.buildQueryFromSourceParams([
          new StringChunk("("),
          chunk._.sql,
          new StringChunk(") "),
          new Name(chunk._.alias)
        ], config2);
      }
      if (isPgEnum(chunk)) {
        if (chunk.schema) {
          return { sql: escapeName(chunk.schema) + "." + escapeName(chunk.enumName), params: [] };
        }
        return { sql: escapeName(chunk.enumName), params: [] };
      }
      if (isSQLWrapper(chunk)) {
        if (chunk.shouldOmitSQLParens?.()) {
          return this.buildQueryFromSourceParams([chunk.getSQL()], config2);
        }
        return this.buildQueryFromSourceParams([
          new StringChunk("("),
          chunk.getSQL(),
          new StringChunk(")")
        ], config2);
      }
      if (inlineParams) {
        return { sql: this.mapInlineParam(chunk, config2), params: [] };
      }
      return { sql: escapeParam(paramStartIndex.value++, chunk), params: [chunk], typings: ["none"] };
    }));
  }
  mapInlineParam(chunk, { escapeString }) {
    if (chunk === null) {
      return "null";
    }
    if (typeof chunk === "number" || typeof chunk === "boolean") {
      return chunk.toString();
    }
    if (typeof chunk === "string") {
      return escapeString(chunk);
    }
    if (typeof chunk === "object") {
      const mappedValueAsString = chunk.toString();
      if (mappedValueAsString === "[object Object]") {
        return escapeString(JSON.stringify(chunk));
      }
      return escapeString(mappedValueAsString);
    }
    throw new Error("Unexpected param value: " + chunk);
  }
  getSQL() {
    return this;
  }
  as(alias) {
    if (alias === void 0) {
      return this;
    }
    return new _SQL.Aliased(this, alias);
  }
  mapWith(decoder) {
    this.decoder = typeof decoder === "function" ? { mapFromDriverValue: decoder } : decoder;
    return this;
  }
  inlineParams() {
    this.shouldInlineParams = true;
    return this;
  }
  /**
   * This method is used to conditionally include a part of the query.
   *
   * @param condition - Condition to check
   * @returns itself if the condition is `true`, otherwise `undefined`
   */
  if(condition) {
    return condition ? this : void 0;
  }
};
var Name = class {
  static {
    __name(this, "Name");
  }
  constructor(value) {
    this.value = value;
  }
  static [entityKind] = "Name";
  brand;
  getSQL() {
    return new SQL([this]);
  }
};
function isDriverValueEncoder(value) {
  return typeof value === "object" && value !== null && "mapToDriverValue" in value && typeof value.mapToDriverValue === "function";
}
__name(isDriverValueEncoder, "isDriverValueEncoder");
var noopDecoder = {
  mapFromDriverValue: /* @__PURE__ */ __name((value) => value, "mapFromDriverValue")
};
var noopEncoder = {
  mapToDriverValue: /* @__PURE__ */ __name((value) => value, "mapToDriverValue")
};
var noopMapper = {
  ...noopDecoder,
  ...noopEncoder
};
var Param = class {
  static {
    __name(this, "Param");
  }
  /**
   * @param value - Parameter value
   * @param encoder - Encoder to convert the value to a driver parameter
   */
  constructor(value, encoder = noopEncoder) {
    this.value = value;
    this.encoder = encoder;
  }
  static [entityKind] = "Param";
  brand;
  getSQL() {
    return new SQL([this]);
  }
};
function sql(strings, ...params) {
  const queryChunks = [];
  if (params.length > 0 || strings.length > 0 && strings[0] !== "") {
    queryChunks.push(new StringChunk(strings[0]));
  }
  for (const [paramIndex, param2] of params.entries()) {
    queryChunks.push(param2, new StringChunk(strings[paramIndex + 1]));
  }
  return new SQL(queryChunks);
}
__name(sql, "sql");
((sql2) => {
  function empty() {
    return new SQL([]);
  }
  __name(empty, "empty");
  sql2.empty = empty;
  function fromList(list) {
    return new SQL(list);
  }
  __name(fromList, "fromList");
  sql2.fromList = fromList;
  function raw2(str) {
    return new SQL([new StringChunk(str)]);
  }
  __name(raw2, "raw");
  sql2.raw = raw2;
  function join(chunks, separator) {
    const result = [];
    for (const [i, chunk] of chunks.entries()) {
      if (i > 0 && separator !== void 0) {
        result.push(separator);
      }
      result.push(chunk);
    }
    return new SQL(result);
  }
  __name(join, "join");
  sql2.join = join;
  function identifier(value) {
    return new Name(value);
  }
  __name(identifier, "identifier");
  sql2.identifier = identifier;
  function placeholder2(name2) {
    return new Placeholder(name2);
  }
  __name(placeholder2, "placeholder2");
  sql2.placeholder = placeholder2;
  function param2(value, encoder) {
    return new Param(value, encoder);
  }
  __name(param2, "param2");
  sql2.param = param2;
})(sql || (sql = {}));
((SQL2) => {
  class Aliased {
    static {
      __name(this, "Aliased");
    }
    constructor(sql2, fieldAlias) {
      this.sql = sql2;
      this.fieldAlias = fieldAlias;
    }
    static [entityKind] = "SQL.Aliased";
    /** @internal */
    isSelectionField = false;
    getSQL() {
      return this.sql;
    }
    /** @internal */
    clone() {
      return new Aliased(this.sql, this.fieldAlias);
    }
  }
  SQL2.Aliased = Aliased;
})(SQL || (SQL = {}));
var Placeholder = class {
  static {
    __name(this, "Placeholder");
  }
  constructor(name2) {
    this.name = name2;
  }
  static [entityKind] = "Placeholder";
  getSQL() {
    return new SQL([this]);
  }
};
function fillPlaceholders(params, values2) {
  return params.map((p) => {
    if (is(p, Placeholder)) {
      if (!(p.name in values2)) {
        throw new Error(`No value for placeholder "${p.name}" was provided`);
      }
      return values2[p.name];
    }
    if (is(p, Param) && is(p.value, Placeholder)) {
      if (!(p.value.name in values2)) {
        throw new Error(`No value for placeholder "${p.value.name}" was provided`);
      }
      return p.encoder.mapToDriverValue(values2[p.value.name]);
    }
    return p;
  });
}
__name(fillPlaceholders, "fillPlaceholders");
var IsDrizzleView = /* @__PURE__ */ Symbol.for("drizzle:IsDrizzleView");
var View = class {
  static {
    __name(this, "View");
  }
  static [entityKind] = "View";
  /** @internal */
  [ViewBaseConfig];
  /** @internal */
  [IsDrizzleView] = true;
  constructor({ name: name2, schema, selectedFields, query }) {
    this[ViewBaseConfig] = {
      name: name2,
      originalName: name2,
      schema,
      selectedFields,
      query,
      isExisting: !query,
      isAlias: false
    };
  }
  getSQL() {
    return new SQL([this]);
  }
};
Column.prototype.getSQL = function() {
  return new SQL([this]);
};
Table.prototype.getSQL = function() {
  return new SQL([this]);
};
Subquery.prototype.getSQL = function() {
  return new SQL([this]);
};

// ../node_modules/drizzle-orm/alias.js
var ColumnAliasProxyHandler = class {
  static {
    __name(this, "ColumnAliasProxyHandler");
  }
  constructor(table3) {
    this.table = table3;
  }
  static [entityKind] = "ColumnAliasProxyHandler";
  get(columnObj, prop) {
    if (prop === "table") {
      return this.table;
    }
    return columnObj[prop];
  }
};
var TableAliasProxyHandler = class {
  static {
    __name(this, "TableAliasProxyHandler");
  }
  constructor(alias, replaceOriginalName) {
    this.alias = alias;
    this.replaceOriginalName = replaceOriginalName;
  }
  static [entityKind] = "TableAliasProxyHandler";
  get(target, prop) {
    if (prop === Table.Symbol.IsAlias) {
      return true;
    }
    if (prop === Table.Symbol.Name) {
      return this.alias;
    }
    if (this.replaceOriginalName && prop === Table.Symbol.OriginalName) {
      return this.alias;
    }
    if (prop === ViewBaseConfig) {
      return {
        ...target[ViewBaseConfig],
        name: this.alias,
        isAlias: true
      };
    }
    if (prop === Table.Symbol.Columns) {
      const columns2 = target[Table.Symbol.Columns];
      if (!columns2) {
        return columns2;
      }
      const proxiedColumns = {};
      Object.keys(columns2).map((key) => {
        proxiedColumns[key] = new Proxy(
          columns2[key],
          new ColumnAliasProxyHandler(new Proxy(target, this))
        );
      });
      return proxiedColumns;
    }
    const value = target[prop];
    if (is(value, Column)) {
      return new Proxy(value, new ColumnAliasProxyHandler(new Proxy(target, this)));
    }
    return value;
  }
};
var RelationTableAliasProxyHandler = class {
  static {
    __name(this, "RelationTableAliasProxyHandler");
  }
  constructor(alias) {
    this.alias = alias;
  }
  static [entityKind] = "RelationTableAliasProxyHandler";
  get(target, prop) {
    if (prop === "sourceTable") {
      return aliasedTable(target.sourceTable, this.alias);
    }
    return target[prop];
  }
};
function aliasedTable(table3, tableAlias) {
  return new Proxy(table3, new TableAliasProxyHandler(tableAlias, false));
}
__name(aliasedTable, "aliasedTable");
function aliasedTableColumn(column, tableAlias) {
  return new Proxy(
    column,
    new ColumnAliasProxyHandler(new Proxy(column.table, new TableAliasProxyHandler(tableAlias, false)))
  );
}
__name(aliasedTableColumn, "aliasedTableColumn");
function mapColumnsInAliasedSQLToAlias(query, alias) {
  return new SQL.Aliased(mapColumnsInSQLToAlias(query.sql, alias), query.fieldAlias);
}
__name(mapColumnsInAliasedSQLToAlias, "mapColumnsInAliasedSQLToAlias");
function mapColumnsInSQLToAlias(query, alias) {
  return sql.join(query.queryChunks.map((c) => {
    if (is(c, Column)) {
      return aliasedTableColumn(c, alias);
    }
    if (is(c, SQL)) {
      return mapColumnsInSQLToAlias(c, alias);
    }
    if (is(c, SQL.Aliased)) {
      return mapColumnsInAliasedSQLToAlias(c, alias);
    }
    return c;
  }));
}
__name(mapColumnsInSQLToAlias, "mapColumnsInSQLToAlias");

// ../node_modules/drizzle-orm/errors.js
var DrizzleError = class extends Error {
  static {
    __name(this, "DrizzleError");
  }
  static [entityKind] = "DrizzleError";
  constructor({ message, cause }) {
    super(message);
    this.name = "DrizzleError";
    this.cause = cause;
  }
};
var DrizzleQueryError = class _DrizzleQueryError extends Error {
  static {
    __name(this, "DrizzleQueryError");
  }
  constructor(query, params, cause) {
    super(`Failed query: ${query}
params: ${params}`);
    this.query = query;
    this.params = params;
    this.cause = cause;
    Error.captureStackTrace(this, _DrizzleQueryError);
    if (cause) this.cause = cause;
  }
};
var TransactionRollbackError = class extends DrizzleError {
  static {
    __name(this, "TransactionRollbackError");
  }
  static [entityKind] = "TransactionRollbackError";
  constructor() {
    super({ message: "Rollback" });
  }
};

// ../node_modules/drizzle-orm/logger.js
var ConsoleLogWriter = class {
  static {
    __name(this, "ConsoleLogWriter");
  }
  static [entityKind] = "ConsoleLogWriter";
  write(message) {
    console.log(message);
  }
};
var DefaultLogger = class {
  static {
    __name(this, "DefaultLogger");
  }
  static [entityKind] = "DefaultLogger";
  writer;
  constructor(config2) {
    this.writer = config2?.writer ?? new ConsoleLogWriter();
  }
  logQuery(query, params) {
    const stringifiedParams = params.map((p) => {
      try {
        return JSON.stringify(p);
      } catch {
        return String(p);
      }
    });
    const paramsStr = stringifiedParams.length ? ` -- params: [${stringifiedParams.join(", ")}]` : "";
    this.writer.write(`Query: ${query}${paramsStr}`);
  }
};
var NoopLogger = class {
  static {
    __name(this, "NoopLogger");
  }
  static [entityKind] = "NoopLogger";
  logQuery() {
  }
};

// ../node_modules/drizzle-orm/query-promise.js
var QueryPromise = class {
  static {
    __name(this, "QueryPromise");
  }
  static [entityKind] = "QueryPromise";
  [Symbol.toStringTag] = "QueryPromise";
  catch(onRejected) {
    return this.then(void 0, onRejected);
  }
  finally(onFinally) {
    return this.then(
      (value) => {
        onFinally?.();
        return value;
      },
      (reason) => {
        onFinally?.();
        throw reason;
      }
    );
  }
  then(onFulfilled, onRejected) {
    return this.execute().then(onFulfilled, onRejected);
  }
};

// ../node_modules/drizzle-orm/utils.js
function mapResultRow(columns2, row, joinsNotNullableMap) {
  const nullifyMap = {};
  const result = columns2.reduce(
    (result2, { path, field }, columnIndex) => {
      let decoder;
      if (is(field, Column)) {
        decoder = field;
      } else if (is(field, SQL)) {
        decoder = field.decoder;
      } else if (is(field, Subquery)) {
        decoder = field._.sql.decoder;
      } else {
        decoder = field.sql.decoder;
      }
      let node = result2;
      for (const [pathChunkIndex, pathChunk] of path.entries()) {
        if (pathChunkIndex < path.length - 1) {
          if (!(pathChunk in node)) {
            node[pathChunk] = {};
          }
          node = node[pathChunk];
        } else {
          const rawValue = row[columnIndex];
          const value = node[pathChunk] = rawValue === null ? null : decoder.mapFromDriverValue(rawValue);
          if (joinsNotNullableMap && is(field, Column) && path.length === 2) {
            const objectName = path[0];
            if (!(objectName in nullifyMap)) {
              nullifyMap[objectName] = value === null ? getTableName(field.table) : false;
            } else if (typeof nullifyMap[objectName] === "string" && nullifyMap[objectName] !== getTableName(field.table)) {
              nullifyMap[objectName] = false;
            }
          }
        }
      }
      return result2;
    },
    {}
  );
  if (joinsNotNullableMap && Object.keys(nullifyMap).length > 0) {
    for (const [objectName, tableName] of Object.entries(nullifyMap)) {
      if (typeof tableName === "string" && !joinsNotNullableMap[tableName]) {
        result[objectName] = null;
      }
    }
  }
  return result;
}
__name(mapResultRow, "mapResultRow");
function orderSelectedFields(fields, pathPrefix) {
  return Object.entries(fields).reduce((result, [name, field]) => {
    if (typeof name !== "string") {
      return result;
    }
    const newPath = pathPrefix ? [...pathPrefix, name] : [name];
    if (is(field, Column) || is(field, SQL) || is(field, SQL.Aliased) || is(field, Subquery)) {
      result.push({ path: newPath, field });
    } else if (is(field, Table)) {
      result.push(...orderSelectedFields(field[Table.Symbol.Columns], newPath));
    } else {
      result.push(...orderSelectedFields(field, newPath));
    }
    return result;
  }, []);
}
__name(orderSelectedFields, "orderSelectedFields");
function haveSameKeys(left, right) {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) {
    return false;
  }
  for (const [index2, key] of leftKeys.entries()) {
    if (key !== rightKeys[index2]) {
      return false;
    }
  }
  return true;
}
__name(haveSameKeys, "haveSameKeys");
function mapUpdateSet(table3, values2) {
  const entries = Object.entries(values2).filter(([, value]) => value !== void 0).map(([key, value]) => {
    if (is(value, SQL) || is(value, Column)) {
      return [key, value];
    } else {
      return [key, new Param(value, table3[Table.Symbol.Columns][key])];
    }
  });
  if (entries.length === 0) {
    throw new Error("No values to set");
  }
  return Object.fromEntries(entries);
}
__name(mapUpdateSet, "mapUpdateSet");
function applyMixins(baseClass, extendedClasses) {
  for (const extendedClass of extendedClasses) {
    for (const name of Object.getOwnPropertyNames(extendedClass.prototype)) {
      if (name === "constructor") continue;
      Object.defineProperty(
        baseClass.prototype,
        name,
        Object.getOwnPropertyDescriptor(extendedClass.prototype, name) || /* @__PURE__ */ Object.create(null)
      );
    }
  }
}
__name(applyMixins, "applyMixins");
function getTableColumns(table3) {
  return table3[Table.Symbol.Columns];
}
__name(getTableColumns, "getTableColumns");
function getTableLikeName(table3) {
  return is(table3, Subquery) ? table3._.alias : is(table3, View) ? table3[ViewBaseConfig].name : is(table3, SQL) ? void 0 : table3[Table.Symbol.IsAlias] ? table3[Table.Symbol.Name] : table3[Table.Symbol.BaseName];
}
__name(getTableLikeName, "getTableLikeName");
function getColumnNameAndConfig(a, b) {
  return {
    name: typeof a === "string" && a.length > 0 ? a : "",
    config: typeof a === "object" ? a : b
  };
}
__name(getColumnNameAndConfig, "getColumnNameAndConfig");
var textDecoder = typeof TextDecoder === "undefined" ? null : new TextDecoder();

// ../node_modules/drizzle-orm/pg-core/table.js
var InlineForeignKeys = /* @__PURE__ */ Symbol.for("drizzle:PgInlineForeignKeys");
var EnableRLS = /* @__PURE__ */ Symbol.for("drizzle:EnableRLS");
var PgTable = class extends Table {
  static {
    __name(this, "PgTable");
  }
  static [entityKind] = "PgTable";
  /** @internal */
  static Symbol = Object.assign({}, Table.Symbol, {
    InlineForeignKeys,
    EnableRLS
  });
  /**@internal */
  [InlineForeignKeys] = [];
  /** @internal */
  [EnableRLS] = false;
  /** @internal */
  [Table.Symbol.ExtraConfigBuilder] = void 0;
  /** @internal */
  [Table.Symbol.ExtraConfigColumns] = {};
};

// ../node_modules/drizzle-orm/pg-core/primary-keys.js
var PrimaryKeyBuilder = class {
  static {
    __name(this, "PrimaryKeyBuilder");
  }
  static [entityKind] = "PgPrimaryKeyBuilder";
  /** @internal */
  columns;
  /** @internal */
  name;
  constructor(columns2, name) {
    this.columns = columns2;
    this.name = name;
  }
  /** @internal */
  build(table3) {
    return new PrimaryKey(table3, this.columns, this.name);
  }
};
var PrimaryKey = class {
  static {
    __name(this, "PrimaryKey");
  }
  constructor(table3, columns2, name) {
    this.table = table3;
    this.columns = columns2;
    this.name = name;
  }
  static [entityKind] = "PgPrimaryKey";
  columns;
  name;
  getName() {
    return this.name ?? `${this.table[PgTable.Symbol.Name]}_${this.columns.map((column) => column.name).join("_")}_pk`;
  }
};

// ../node_modules/drizzle-orm/sql/expressions/conditions.js
function bindIfParam(value, column) {
  if (isDriverValueEncoder(column) && !isSQLWrapper(value) && !is(value, Param) && !is(value, Placeholder) && !is(value, Column) && !is(value, Table) && !is(value, View)) {
    return new Param(value, column);
  }
  return value;
}
__name(bindIfParam, "bindIfParam");
var eq = /* @__PURE__ */ __name((left, right) => {
  return sql`${left} = ${bindIfParam(right, left)}`;
}, "eq");
var ne = /* @__PURE__ */ __name((left, right) => {
  return sql`${left} <> ${bindIfParam(right, left)}`;
}, "ne");
function and(...unfilteredConditions) {
  const conditions = unfilteredConditions.filter(
    (c) => c !== void 0
  );
  if (conditions.length === 0) {
    return void 0;
  }
  if (conditions.length === 1) {
    return new SQL(conditions);
  }
  return new SQL([
    new StringChunk("("),
    sql.join(conditions, new StringChunk(" and ")),
    new StringChunk(")")
  ]);
}
__name(and, "and");
function or(...unfilteredConditions) {
  const conditions = unfilteredConditions.filter(
    (c) => c !== void 0
  );
  if (conditions.length === 0) {
    return void 0;
  }
  if (conditions.length === 1) {
    return new SQL(conditions);
  }
  return new SQL([
    new StringChunk("("),
    sql.join(conditions, new StringChunk(" or ")),
    new StringChunk(")")
  ]);
}
__name(or, "or");
function not(condition) {
  return sql`not ${condition}`;
}
__name(not, "not");
var gt = /* @__PURE__ */ __name((left, right) => {
  return sql`${left} > ${bindIfParam(right, left)}`;
}, "gt");
var gte = /* @__PURE__ */ __name((left, right) => {
  return sql`${left} >= ${bindIfParam(right, left)}`;
}, "gte");
var lt = /* @__PURE__ */ __name((left, right) => {
  return sql`${left} < ${bindIfParam(right, left)}`;
}, "lt");
var lte = /* @__PURE__ */ __name((left, right) => {
  return sql`${left} <= ${bindIfParam(right, left)}`;
}, "lte");
function inArray(column, values2) {
  if (Array.isArray(values2)) {
    if (values2.length === 0) {
      return sql`false`;
    }
    return sql`${column} in ${values2.map((v) => bindIfParam(v, column))}`;
  }
  return sql`${column} in ${bindIfParam(values2, column)}`;
}
__name(inArray, "inArray");
function notInArray(column, values2) {
  if (Array.isArray(values2)) {
    if (values2.length === 0) {
      return sql`true`;
    }
    return sql`${column} not in ${values2.map((v) => bindIfParam(v, column))}`;
  }
  return sql`${column} not in ${bindIfParam(values2, column)}`;
}
__name(notInArray, "notInArray");
function isNull(value) {
  return sql`${value} is null`;
}
__name(isNull, "isNull");
function isNotNull(value) {
  return sql`${value} is not null`;
}
__name(isNotNull, "isNotNull");
function exists(subquery) {
  return sql`exists ${subquery}`;
}
__name(exists, "exists");
function notExists(subquery) {
  return sql`not exists ${subquery}`;
}
__name(notExists, "notExists");
function between(column, min, max) {
  return sql`${column} between ${bindIfParam(min, column)} and ${bindIfParam(
    max,
    column
  )}`;
}
__name(between, "between");
function notBetween(column, min, max) {
  return sql`${column} not between ${bindIfParam(
    min,
    column
  )} and ${bindIfParam(max, column)}`;
}
__name(notBetween, "notBetween");
function like(column, value) {
  return sql`${column} like ${value}`;
}
__name(like, "like");
function notLike(column, value) {
  return sql`${column} not like ${value}`;
}
__name(notLike, "notLike");
function ilike(column, value) {
  return sql`${column} ilike ${value}`;
}
__name(ilike, "ilike");
function notIlike(column, value) {
  return sql`${column} not ilike ${value}`;
}
__name(notIlike, "notIlike");

// ../node_modules/drizzle-orm/sql/expressions/select.js
function asc(column) {
  return sql`${column} asc`;
}
__name(asc, "asc");
function desc(column) {
  return sql`${column} desc`;
}
__name(desc, "desc");

// ../node_modules/drizzle-orm/relations.js
var Relation = class {
  static {
    __name(this, "Relation");
  }
  constructor(sourceTable, referencedTable, relationName) {
    this.sourceTable = sourceTable;
    this.referencedTable = referencedTable;
    this.relationName = relationName;
    this.referencedTableName = referencedTable[Table.Symbol.Name];
  }
  static [entityKind] = "Relation";
  referencedTableName;
  fieldName;
};
var Relations = class {
  static {
    __name(this, "Relations");
  }
  constructor(table3, config2) {
    this.table = table3;
    this.config = config2;
  }
  static [entityKind] = "Relations";
};
var One = class _One extends Relation {
  static {
    __name(this, "One");
  }
  constructor(sourceTable, referencedTable, config2, isNullable) {
    super(sourceTable, referencedTable, config2?.relationName);
    this.config = config2;
    this.isNullable = isNullable;
  }
  static [entityKind] = "One";
  withFieldName(fieldName) {
    const relation = new _One(
      this.sourceTable,
      this.referencedTable,
      this.config,
      this.isNullable
    );
    relation.fieldName = fieldName;
    return relation;
  }
};
var Many = class _Many extends Relation {
  static {
    __name(this, "Many");
  }
  constructor(sourceTable, referencedTable, config2) {
    super(sourceTable, referencedTable, config2?.relationName);
    this.config = config2;
  }
  static [entityKind] = "Many";
  withFieldName(fieldName) {
    const relation = new _Many(
      this.sourceTable,
      this.referencedTable,
      this.config
    );
    relation.fieldName = fieldName;
    return relation;
  }
};
function getOperators() {
  return {
    and,
    between,
    eq,
    exists,
    gt,
    gte,
    ilike,
    inArray,
    isNull,
    isNotNull,
    like,
    lt,
    lte,
    ne,
    not,
    notBetween,
    notExists,
    notLike,
    notIlike,
    notInArray,
    or,
    sql
  };
}
__name(getOperators, "getOperators");
function getOrderByOperators() {
  return {
    sql,
    asc,
    desc
  };
}
__name(getOrderByOperators, "getOrderByOperators");
function extractTablesRelationalConfig(schema, configHelpers) {
  if (Object.keys(schema).length === 1 && "default" in schema && !is(schema["default"], Table)) {
    schema = schema["default"];
  }
  const tableNamesMap = {};
  const relationsBuffer = {};
  const tablesConfig = {};
  for (const [key, value] of Object.entries(schema)) {
    if (is(value, Table)) {
      const dbName = getTableUniqueName(value);
      const bufferedRelations = relationsBuffer[dbName];
      tableNamesMap[dbName] = key;
      tablesConfig[key] = {
        tsName: key,
        dbName: value[Table.Symbol.Name],
        schema: value[Table.Symbol.Schema],
        columns: value[Table.Symbol.Columns],
        relations: bufferedRelations?.relations ?? {},
        primaryKey: bufferedRelations?.primaryKey ?? []
      };
      for (const column of Object.values(
        value[Table.Symbol.Columns]
      )) {
        if (column.primary) {
          tablesConfig[key].primaryKey.push(column);
        }
      }
      const extraConfig = value[Table.Symbol.ExtraConfigBuilder]?.(value[Table.Symbol.ExtraConfigColumns]);
      if (extraConfig) {
        for (const configEntry of Object.values(extraConfig)) {
          if (is(configEntry, PrimaryKeyBuilder)) {
            tablesConfig[key].primaryKey.push(...configEntry.columns);
          }
        }
      }
    } else if (is(value, Relations)) {
      const dbName = getTableUniqueName(value.table);
      const tableName = tableNamesMap[dbName];
      const relations2 = value.config(
        configHelpers(value.table)
      );
      let primaryKey2;
      for (const [relationName, relation] of Object.entries(relations2)) {
        if (tableName) {
          const tableConfig = tablesConfig[tableName];
          tableConfig.relations[relationName] = relation;
          if (primaryKey2) {
            tableConfig.primaryKey.push(...primaryKey2);
          }
        } else {
          if (!(dbName in relationsBuffer)) {
            relationsBuffer[dbName] = {
              relations: {},
              primaryKey: primaryKey2
            };
          }
          relationsBuffer[dbName].relations[relationName] = relation;
        }
      }
    }
  }
  return { tables: tablesConfig, tableNamesMap };
}
__name(extractTablesRelationalConfig, "extractTablesRelationalConfig");
function createOne(sourceTable) {
  return /* @__PURE__ */ __name(function one(table3, config2) {
    return new One(
      sourceTable,
      table3,
      config2,
      config2?.fields.reduce((res, f) => res && f.notNull, true) ?? false
    );
  }, "one");
}
__name(createOne, "createOne");
function createMany(sourceTable) {
  return /* @__PURE__ */ __name(function many(referencedTable, config2) {
    return new Many(sourceTable, referencedTable, config2);
  }, "many");
}
__name(createMany, "createMany");
function normalizeRelation(schema, tableNamesMap, relation) {
  if (is(relation, One) && relation.config) {
    return {
      fields: relation.config.fields,
      references: relation.config.references
    };
  }
  const referencedTableTsName = tableNamesMap[getTableUniqueName(relation.referencedTable)];
  if (!referencedTableTsName) {
    throw new Error(
      `Table "${relation.referencedTable[Table.Symbol.Name]}" not found in schema`
    );
  }
  const referencedTableConfig = schema[referencedTableTsName];
  if (!referencedTableConfig) {
    throw new Error(`Table "${referencedTableTsName}" not found in schema`);
  }
  const sourceTable = relation.sourceTable;
  const sourceTableTsName = tableNamesMap[getTableUniqueName(sourceTable)];
  if (!sourceTableTsName) {
    throw new Error(
      `Table "${sourceTable[Table.Symbol.Name]}" not found in schema`
    );
  }
  const reverseRelations = [];
  for (const referencedTableRelation of Object.values(
    referencedTableConfig.relations
  )) {
    if (relation.relationName && relation !== referencedTableRelation && referencedTableRelation.relationName === relation.relationName || !relation.relationName && referencedTableRelation.referencedTable === relation.sourceTable) {
      reverseRelations.push(referencedTableRelation);
    }
  }
  if (reverseRelations.length > 1) {
    throw relation.relationName ? new Error(
      `There are multiple relations with name "${relation.relationName}" in table "${referencedTableTsName}"`
    ) : new Error(
      `There are multiple relations between "${referencedTableTsName}" and "${relation.sourceTable[Table.Symbol.Name]}". Please specify relation name`
    );
  }
  if (reverseRelations[0] && is(reverseRelations[0], One) && reverseRelations[0].config) {
    return {
      fields: reverseRelations[0].config.references,
      references: reverseRelations[0].config.fields
    };
  }
  throw new Error(
    `There is not enough information to infer relation "${sourceTableTsName}.${relation.fieldName}"`
  );
}
__name(normalizeRelation, "normalizeRelation");
function createTableRelationsHelpers(sourceTable) {
  return {
    one: createOne(sourceTable),
    many: createMany(sourceTable)
  };
}
__name(createTableRelationsHelpers, "createTableRelationsHelpers");
function mapRelationalRow(tablesConfig, tableConfig, row, buildQueryResultSelection, mapColumnValue = (value) => value) {
  const result = {};
  for (const [
    selectionItemIndex,
    selectionItem
  ] of buildQueryResultSelection.entries()) {
    if (selectionItem.isJson) {
      const relation = tableConfig.relations[selectionItem.tsKey];
      const rawSubRows = row[selectionItemIndex];
      const subRows = typeof rawSubRows === "string" ? JSON.parse(rawSubRows) : rawSubRows;
      result[selectionItem.tsKey] = is(relation, One) ? subRows && mapRelationalRow(
        tablesConfig,
        tablesConfig[selectionItem.relationTableTsKey],
        subRows,
        selectionItem.selection,
        mapColumnValue
      ) : subRows.map(
        (subRow) => mapRelationalRow(
          tablesConfig,
          tablesConfig[selectionItem.relationTableTsKey],
          subRow,
          selectionItem.selection,
          mapColumnValue
        )
      );
    } else {
      const value = mapColumnValue(row[selectionItemIndex]);
      const field = selectionItem.field;
      let decoder;
      if (is(field, Column)) {
        decoder = field;
      } else if (is(field, SQL)) {
        decoder = field.decoder;
      } else {
        decoder = field.sql.decoder;
      }
      result[selectionItem.tsKey] = value === null ? null : decoder.mapFromDriverValue(value);
    }
  }
  return result;
}
__name(mapRelationalRow, "mapRelationalRow");

// ../node_modules/hono/dist/helper/factory/index.js
var createMiddleware = /* @__PURE__ */ __name((middleware) => middleware, "createMiddleware");

// ../node_modules/drizzle-orm/selection-proxy.js
var SelectionProxyHandler = class _SelectionProxyHandler {
  static {
    __name(this, "SelectionProxyHandler");
  }
  static [entityKind] = "SelectionProxyHandler";
  config;
  constructor(config2) {
    this.config = { ...config2 };
  }
  get(subquery, prop) {
    if (prop === "_") {
      return {
        ...subquery["_"],
        selectedFields: new Proxy(
          subquery._.selectedFields,
          this
        )
      };
    }
    if (prop === ViewBaseConfig) {
      return {
        ...subquery[ViewBaseConfig],
        selectedFields: new Proxy(
          subquery[ViewBaseConfig].selectedFields,
          this
        )
      };
    }
    if (typeof prop === "symbol") {
      return subquery[prop];
    }
    const columns2 = is(subquery, Subquery) ? subquery._.selectedFields : is(subquery, View) ? subquery[ViewBaseConfig].selectedFields : subquery;
    const value = columns2[prop];
    if (is(value, SQL.Aliased)) {
      if (this.config.sqlAliasedBehavior === "sql" && !value.isSelectionField) {
        return value.sql;
      }
      const newValue = value.clone();
      newValue.isSelectionField = true;
      return newValue;
    }
    if (is(value, SQL)) {
      if (this.config.sqlBehavior === "sql") {
        return value;
      }
      throw new Error(
        `You tried to reference "${prop}" field from a subquery, which is a raw SQL field, but it doesn't have an alias declared. Please add an alias to the field using ".as('alias')" method.`
      );
    }
    if (is(value, Column)) {
      if (this.config.alias) {
        return new Proxy(
          value,
          new ColumnAliasProxyHandler(
            new Proxy(
              value.table,
              new TableAliasProxyHandler(this.config.alias, this.config.replaceOriginalName ?? false)
            )
          )
        );
      }
      return value;
    }
    if (typeof value !== "object" || value === null) {
      return value;
    }
    return new Proxy(value, new _SelectionProxyHandler(this.config));
  }
};

// ../node_modules/drizzle-orm/sqlite-core/foreign-keys.js
var ForeignKeyBuilder2 = class {
  static {
    __name(this, "ForeignKeyBuilder");
  }
  static [entityKind] = "SQLiteForeignKeyBuilder";
  /** @internal */
  reference;
  /** @internal */
  _onUpdate;
  /** @internal */
  _onDelete;
  constructor(config2, actions) {
    this.reference = () => {
      const { name, columns: columns2, foreignColumns } = config2();
      return { name, columns: columns2, foreignTable: foreignColumns[0].table, foreignColumns };
    };
    if (actions) {
      this._onUpdate = actions.onUpdate;
      this._onDelete = actions.onDelete;
    }
  }
  onUpdate(action) {
    this._onUpdate = action;
    return this;
  }
  onDelete(action) {
    this._onDelete = action;
    return this;
  }
  /** @internal */
  build(table3) {
    return new ForeignKey2(table3, this);
  }
};
var ForeignKey2 = class {
  static {
    __name(this, "ForeignKey");
  }
  constructor(table3, builder) {
    this.table = table3;
    this.reference = builder.reference;
    this.onUpdate = builder._onUpdate;
    this.onDelete = builder._onDelete;
  }
  static [entityKind] = "SQLiteForeignKey";
  reference;
  onUpdate;
  onDelete;
  getName() {
    const { name, columns: columns2, foreignColumns } = this.reference();
    const columnNames = columns2.map((column) => column.name);
    const foreignColumnNames = foreignColumns.map((column) => column.name);
    const chunks = [
      this.table[TableName],
      ...columnNames,
      foreignColumns[0].table[TableName],
      ...foreignColumnNames
    ];
    return name ?? `${chunks.join("_")}_fk`;
  }
};

// ../node_modules/drizzle-orm/sqlite-core/unique-constraint.js
function uniqueKeyName2(table3, columns2) {
  return `${table3[TableName]}_${columns2.join("_")}_unique`;
}
__name(uniqueKeyName2, "uniqueKeyName");
var UniqueConstraintBuilder2 = class {
  static {
    __name(this, "UniqueConstraintBuilder");
  }
  constructor(columns2, name) {
    this.name = name;
    this.columns = columns2;
  }
  static [entityKind] = "SQLiteUniqueConstraintBuilder";
  /** @internal */
  columns;
  /** @internal */
  build(table3) {
    return new UniqueConstraint2(table3, this.columns, this.name);
  }
};
var UniqueOnConstraintBuilder2 = class {
  static {
    __name(this, "UniqueOnConstraintBuilder");
  }
  static [entityKind] = "SQLiteUniqueOnConstraintBuilder";
  /** @internal */
  name;
  constructor(name) {
    this.name = name;
  }
  on(...columns2) {
    return new UniqueConstraintBuilder2(columns2, this.name);
  }
};
var UniqueConstraint2 = class {
  static {
    __name(this, "UniqueConstraint");
  }
  constructor(table3, columns2, name) {
    this.table = table3;
    this.columns = columns2;
    this.name = name ?? uniqueKeyName2(this.table, this.columns.map((column) => column.name));
  }
  static [entityKind] = "SQLiteUniqueConstraint";
  columns;
  name;
  getName() {
    return this.name;
  }
};

// ../node_modules/drizzle-orm/sqlite-core/columns/common.js
var SQLiteColumnBuilder = class extends ColumnBuilder {
  static {
    __name(this, "SQLiteColumnBuilder");
  }
  static [entityKind] = "SQLiteColumnBuilder";
  foreignKeyConfigs = [];
  references(ref2, actions = {}) {
    this.foreignKeyConfigs.push({ ref: ref2, actions });
    return this;
  }
  unique(name) {
    this.config.isUnique = true;
    this.config.uniqueName = name;
    return this;
  }
  generatedAlwaysAs(as, config2) {
    this.config.generated = {
      as,
      type: "always",
      mode: config2?.mode ?? "virtual"
    };
    return this;
  }
  /** @internal */
  buildForeignKeys(column, table3) {
    return this.foreignKeyConfigs.map(({ ref: ref2, actions }) => {
      return ((ref22, actions2) => {
        const builder = new ForeignKeyBuilder2(() => {
          const foreignColumn = ref22();
          return { columns: [column], foreignColumns: [foreignColumn] };
        });
        if (actions2.onUpdate) {
          builder.onUpdate(actions2.onUpdate);
        }
        if (actions2.onDelete) {
          builder.onDelete(actions2.onDelete);
        }
        return builder.build(table3);
      })(ref2, actions);
    });
  }
};
var SQLiteColumn = class extends Column {
  static {
    __name(this, "SQLiteColumn");
  }
  constructor(table3, config2) {
    if (!config2.uniqueName) {
      config2.uniqueName = uniqueKeyName2(table3, [config2.name]);
    }
    super(table3, config2);
    this.table = table3;
  }
  static [entityKind] = "SQLiteColumn";
};

// ../node_modules/drizzle-orm/sqlite-core/columns/blob.js
var SQLiteBigIntBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteBigIntBuilder");
  }
  static [entityKind] = "SQLiteBigIntBuilder";
  constructor(name) {
    super(name, "bigint", "SQLiteBigInt");
  }
  /** @internal */
  build(table3) {
    return new SQLiteBigInt(table3, this.config);
  }
};
var SQLiteBigInt = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteBigInt");
  }
  static [entityKind] = "SQLiteBigInt";
  getSQLType() {
    return "blob";
  }
  mapFromDriverValue(value) {
    if (typeof Buffer !== "undefined" && Buffer.from) {
      const buf = Buffer.isBuffer(value) ? value : value instanceof ArrayBuffer ? Buffer.from(value) : value.buffer ? Buffer.from(value.buffer, value.byteOffset, value.byteLength) : Buffer.from(value);
      return BigInt(buf.toString("utf8"));
    }
    return BigInt(textDecoder.decode(value));
  }
  mapToDriverValue(value) {
    return Buffer.from(value.toString());
  }
};
var SQLiteBlobJsonBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteBlobJsonBuilder");
  }
  static [entityKind] = "SQLiteBlobJsonBuilder";
  constructor(name) {
    super(name, "json", "SQLiteBlobJson");
  }
  /** @internal */
  build(table3) {
    return new SQLiteBlobJson(
      table3,
      this.config
    );
  }
};
var SQLiteBlobJson = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteBlobJson");
  }
  static [entityKind] = "SQLiteBlobJson";
  getSQLType() {
    return "blob";
  }
  mapFromDriverValue(value) {
    if (typeof Buffer !== "undefined" && Buffer.from) {
      const buf = Buffer.isBuffer(value) ? value : value instanceof ArrayBuffer ? Buffer.from(value) : value.buffer ? Buffer.from(value.buffer, value.byteOffset, value.byteLength) : Buffer.from(value);
      return JSON.parse(buf.toString("utf8"));
    }
    return JSON.parse(textDecoder.decode(value));
  }
  mapToDriverValue(value) {
    return Buffer.from(JSON.stringify(value));
  }
};
var SQLiteBlobBufferBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteBlobBufferBuilder");
  }
  static [entityKind] = "SQLiteBlobBufferBuilder";
  constructor(name) {
    super(name, "buffer", "SQLiteBlobBuffer");
  }
  /** @internal */
  build(table3) {
    return new SQLiteBlobBuffer(table3, this.config);
  }
};
var SQLiteBlobBuffer = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteBlobBuffer");
  }
  static [entityKind] = "SQLiteBlobBuffer";
  mapFromDriverValue(value) {
    if (Buffer.isBuffer(value)) {
      return value;
    }
    return Buffer.from(value);
  }
  getSQLType() {
    return "blob";
  }
};
function blob(a, b) {
  const { name, config: config2 } = getColumnNameAndConfig(a, b);
  if (config2?.mode === "json") {
    return new SQLiteBlobJsonBuilder(name);
  }
  if (config2?.mode === "bigint") {
    return new SQLiteBigIntBuilder(name);
  }
  return new SQLiteBlobBufferBuilder(name);
}
__name(blob, "blob");

// ../node_modules/drizzle-orm/sqlite-core/columns/custom.js
var SQLiteCustomColumnBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteCustomColumnBuilder");
  }
  static [entityKind] = "SQLiteCustomColumnBuilder";
  constructor(name, fieldConfig, customTypeParams) {
    super(name, "custom", "SQLiteCustomColumn");
    this.config.fieldConfig = fieldConfig;
    this.config.customTypeParams = customTypeParams;
  }
  /** @internal */
  build(table3) {
    return new SQLiteCustomColumn(
      table3,
      this.config
    );
  }
};
var SQLiteCustomColumn = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteCustomColumn");
  }
  static [entityKind] = "SQLiteCustomColumn";
  sqlName;
  mapTo;
  mapFrom;
  constructor(table3, config2) {
    super(table3, config2);
    this.sqlName = config2.customTypeParams.dataType(config2.fieldConfig);
    this.mapTo = config2.customTypeParams.toDriver;
    this.mapFrom = config2.customTypeParams.fromDriver;
  }
  getSQLType() {
    return this.sqlName;
  }
  mapFromDriverValue(value) {
    return typeof this.mapFrom === "function" ? this.mapFrom(value) : value;
  }
  mapToDriverValue(value) {
    return typeof this.mapTo === "function" ? this.mapTo(value) : value;
  }
};
function customType(customTypeParams) {
  return (a, b) => {
    const { name, config: config2 } = getColumnNameAndConfig(a, b);
    return new SQLiteCustomColumnBuilder(
      name,
      config2,
      customTypeParams
    );
  };
}
__name(customType, "customType");

// ../node_modules/drizzle-orm/sqlite-core/columns/integer.js
var SQLiteBaseIntegerBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteBaseIntegerBuilder");
  }
  static [entityKind] = "SQLiteBaseIntegerBuilder";
  constructor(name, dataType, columnType) {
    super(name, dataType, columnType);
    this.config.autoIncrement = false;
  }
  primaryKey(config2) {
    if (config2?.autoIncrement) {
      this.config.autoIncrement = true;
    }
    this.config.hasDefault = true;
    return super.primaryKey();
  }
};
var SQLiteBaseInteger = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteBaseInteger");
  }
  static [entityKind] = "SQLiteBaseInteger";
  autoIncrement = this.config.autoIncrement;
  getSQLType() {
    return "integer";
  }
};
var SQLiteIntegerBuilder = class extends SQLiteBaseIntegerBuilder {
  static {
    __name(this, "SQLiteIntegerBuilder");
  }
  static [entityKind] = "SQLiteIntegerBuilder";
  constructor(name) {
    super(name, "number", "SQLiteInteger");
  }
  build(table3) {
    return new SQLiteInteger(
      table3,
      this.config
    );
  }
};
var SQLiteInteger = class extends SQLiteBaseInteger {
  static {
    __name(this, "SQLiteInteger");
  }
  static [entityKind] = "SQLiteInteger";
};
var SQLiteTimestampBuilder = class extends SQLiteBaseIntegerBuilder {
  static {
    __name(this, "SQLiteTimestampBuilder");
  }
  static [entityKind] = "SQLiteTimestampBuilder";
  constructor(name, mode) {
    super(name, "date", "SQLiteTimestamp");
    this.config.mode = mode;
  }
  /**
   * @deprecated Use `default()` with your own expression instead.
   *
   * Adds `DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer))` to the column, which is the current epoch timestamp in milliseconds.
   */
  defaultNow() {
    return this.default(sql`(cast((julianday('now') - 2440587.5)*86400000 as integer))`);
  }
  build(table3) {
    return new SQLiteTimestamp(
      table3,
      this.config
    );
  }
};
var SQLiteTimestamp = class extends SQLiteBaseInteger {
  static {
    __name(this, "SQLiteTimestamp");
  }
  static [entityKind] = "SQLiteTimestamp";
  mode = this.config.mode;
  mapFromDriverValue(value) {
    if (this.config.mode === "timestamp") {
      return new Date(value * 1e3);
    }
    return new Date(value);
  }
  mapToDriverValue(value) {
    const unix = value.getTime();
    if (this.config.mode === "timestamp") {
      return Math.floor(unix / 1e3);
    }
    return unix;
  }
};
var SQLiteBooleanBuilder = class extends SQLiteBaseIntegerBuilder {
  static {
    __name(this, "SQLiteBooleanBuilder");
  }
  static [entityKind] = "SQLiteBooleanBuilder";
  constructor(name, mode) {
    super(name, "boolean", "SQLiteBoolean");
    this.config.mode = mode;
  }
  build(table3) {
    return new SQLiteBoolean(
      table3,
      this.config
    );
  }
};
var SQLiteBoolean = class extends SQLiteBaseInteger {
  static {
    __name(this, "SQLiteBoolean");
  }
  static [entityKind] = "SQLiteBoolean";
  mode = this.config.mode;
  mapFromDriverValue(value) {
    return Number(value) === 1;
  }
  mapToDriverValue(value) {
    return value ? 1 : 0;
  }
};
function integer(a, b) {
  const { name, config: config2 } = getColumnNameAndConfig(a, b);
  if (config2?.mode === "timestamp" || config2?.mode === "timestamp_ms") {
    return new SQLiteTimestampBuilder(name, config2.mode);
  }
  if (config2?.mode === "boolean") {
    return new SQLiteBooleanBuilder(name, config2.mode);
  }
  return new SQLiteIntegerBuilder(name);
}
__name(integer, "integer");

// ../node_modules/drizzle-orm/sqlite-core/columns/numeric.js
var SQLiteNumericBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteNumericBuilder");
  }
  static [entityKind] = "SQLiteNumericBuilder";
  constructor(name) {
    super(name, "string", "SQLiteNumeric");
  }
  /** @internal */
  build(table3) {
    return new SQLiteNumeric(
      table3,
      this.config
    );
  }
};
var SQLiteNumeric = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteNumeric");
  }
  static [entityKind] = "SQLiteNumeric";
  mapFromDriverValue(value) {
    if (typeof value === "string") return value;
    return String(value);
  }
  getSQLType() {
    return "numeric";
  }
};
var SQLiteNumericNumberBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteNumericNumberBuilder");
  }
  static [entityKind] = "SQLiteNumericNumberBuilder";
  constructor(name) {
    super(name, "number", "SQLiteNumericNumber");
  }
  /** @internal */
  build(table3) {
    return new SQLiteNumericNumber(
      table3,
      this.config
    );
  }
};
var SQLiteNumericNumber = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteNumericNumber");
  }
  static [entityKind] = "SQLiteNumericNumber";
  mapFromDriverValue(value) {
    if (typeof value === "number") return value;
    return Number(value);
  }
  mapToDriverValue = String;
  getSQLType() {
    return "numeric";
  }
};
var SQLiteNumericBigIntBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteNumericBigIntBuilder");
  }
  static [entityKind] = "SQLiteNumericBigIntBuilder";
  constructor(name) {
    super(name, "bigint", "SQLiteNumericBigInt");
  }
  /** @internal */
  build(table3) {
    return new SQLiteNumericBigInt(
      table3,
      this.config
    );
  }
};
var SQLiteNumericBigInt = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteNumericBigInt");
  }
  static [entityKind] = "SQLiteNumericBigInt";
  mapFromDriverValue = BigInt;
  mapToDriverValue = String;
  getSQLType() {
    return "numeric";
  }
};
function numeric(a, b) {
  const { name, config: config2 } = getColumnNameAndConfig(a, b);
  const mode = config2?.mode;
  return mode === "number" ? new SQLiteNumericNumberBuilder(name) : mode === "bigint" ? new SQLiteNumericBigIntBuilder(name) : new SQLiteNumericBuilder(name);
}
__name(numeric, "numeric");

// ../node_modules/drizzle-orm/sqlite-core/columns/real.js
var SQLiteRealBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteRealBuilder");
  }
  static [entityKind] = "SQLiteRealBuilder";
  constructor(name) {
    super(name, "number", "SQLiteReal");
  }
  /** @internal */
  build(table3) {
    return new SQLiteReal(table3, this.config);
  }
};
var SQLiteReal = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteReal");
  }
  static [entityKind] = "SQLiteReal";
  getSQLType() {
    return "real";
  }
};
function real(name) {
  return new SQLiteRealBuilder(name ?? "");
}
__name(real, "real");

// ../node_modules/drizzle-orm/sqlite-core/columns/text.js
var SQLiteTextBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteTextBuilder");
  }
  static [entityKind] = "SQLiteTextBuilder";
  constructor(name, config2) {
    super(name, "string", "SQLiteText");
    this.config.enumValues = config2.enum;
    this.config.length = config2.length;
  }
  /** @internal */
  build(table3) {
    return new SQLiteText(
      table3,
      this.config
    );
  }
};
var SQLiteText = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteText");
  }
  static [entityKind] = "SQLiteText";
  enumValues = this.config.enumValues;
  length = this.config.length;
  constructor(table3, config2) {
    super(table3, config2);
  }
  getSQLType() {
    return `text${this.config.length ? `(${this.config.length})` : ""}`;
  }
};
var SQLiteTextJsonBuilder = class extends SQLiteColumnBuilder {
  static {
    __name(this, "SQLiteTextJsonBuilder");
  }
  static [entityKind] = "SQLiteTextJsonBuilder";
  constructor(name) {
    super(name, "json", "SQLiteTextJson");
  }
  /** @internal */
  build(table3) {
    return new SQLiteTextJson(
      table3,
      this.config
    );
  }
};
var SQLiteTextJson = class extends SQLiteColumn {
  static {
    __name(this, "SQLiteTextJson");
  }
  static [entityKind] = "SQLiteTextJson";
  getSQLType() {
    return "text";
  }
  mapFromDriverValue(value) {
    return JSON.parse(value);
  }
  mapToDriverValue(value) {
    return JSON.stringify(value);
  }
};
function text(a, b = {}) {
  const { name, config: config2 } = getColumnNameAndConfig(a, b);
  if (config2.mode === "json") {
    return new SQLiteTextJsonBuilder(name);
  }
  return new SQLiteTextBuilder(name, config2);
}
__name(text, "text");

// ../node_modules/drizzle-orm/sqlite-core/columns/all.js
function getSQLiteColumnBuilders() {
  return {
    blob,
    customType,
    integer,
    numeric,
    real,
    text
  };
}
__name(getSQLiteColumnBuilders, "getSQLiteColumnBuilders");

// ../node_modules/drizzle-orm/sqlite-core/table.js
var InlineForeignKeys2 = /* @__PURE__ */ Symbol.for("drizzle:SQLiteInlineForeignKeys");
var SQLiteTable = class extends Table {
  static {
    __name(this, "SQLiteTable");
  }
  static [entityKind] = "SQLiteTable";
  /** @internal */
  static Symbol = Object.assign({}, Table.Symbol, {
    InlineForeignKeys: InlineForeignKeys2
  });
  /** @internal */
  [Table.Symbol.Columns];
  /** @internal */
  [InlineForeignKeys2] = [];
  /** @internal */
  [Table.Symbol.ExtraConfigBuilder] = void 0;
};
function sqliteTableBase(name, columns2, extraConfig, schema, baseName = name) {
  const rawTable = new SQLiteTable(name, schema, baseName);
  const parsedColumns = typeof columns2 === "function" ? columns2(getSQLiteColumnBuilders()) : columns2;
  const builtColumns = Object.fromEntries(
    Object.entries(parsedColumns).map(([name2, colBuilderBase]) => {
      const colBuilder = colBuilderBase;
      colBuilder.setName(name2);
      const column = colBuilder.build(rawTable);
      rawTable[InlineForeignKeys2].push(...colBuilder.buildForeignKeys(column, rawTable));
      return [name2, column];
    })
  );
  const table3 = Object.assign(rawTable, builtColumns);
  table3[Table.Symbol.Columns] = builtColumns;
  table3[Table.Symbol.ExtraConfigColumns] = builtColumns;
  if (extraConfig) {
    table3[SQLiteTable.Symbol.ExtraConfigBuilder] = extraConfig;
  }
  return table3;
}
__name(sqliteTableBase, "sqliteTableBase");
var sqliteTable = /* @__PURE__ */ __name((name, columns2, extraConfig) => {
  return sqliteTableBase(name, columns2, extraConfig);
}, "sqliteTable");

// ../node_modules/drizzle-orm/sqlite-core/indexes.js
var IndexBuilderOn = class {
  static {
    __name(this, "IndexBuilderOn");
  }
  constructor(name, unique) {
    this.name = name;
    this.unique = unique;
  }
  static [entityKind] = "SQLiteIndexBuilderOn";
  on(...columns2) {
    return new IndexBuilder(this.name, columns2, this.unique);
  }
};
var IndexBuilder = class {
  static {
    __name(this, "IndexBuilder");
  }
  static [entityKind] = "SQLiteIndexBuilder";
  /** @internal */
  config;
  constructor(name, columns2, unique) {
    this.config = {
      name,
      columns: columns2,
      unique,
      where: void 0
    };
  }
  /**
   * Condition for partial index.
   */
  where(condition) {
    this.config.where = condition;
    return this;
  }
  /** @internal */
  build(table3) {
    return new Index(this.config, table3);
  }
};
var Index = class {
  static {
    __name(this, "Index");
  }
  static [entityKind] = "SQLiteIndex";
  config;
  constructor(config2, table3) {
    this.config = { ...config2, table: table3 };
  }
};
function index(name) {
  return new IndexBuilderOn(name, false);
}
__name(index, "index");
function uniqueIndex(name) {
  return new IndexBuilderOn(name, true);
}
__name(uniqueIndex, "uniqueIndex");

// ../node_modules/drizzle-orm/sqlite-core/primary-keys.js
function primaryKey(...config2) {
  if (config2[0].columns) {
    return new PrimaryKeyBuilder2(config2[0].columns, config2[0].name);
  }
  return new PrimaryKeyBuilder2(config2);
}
__name(primaryKey, "primaryKey");
var PrimaryKeyBuilder2 = class {
  static {
    __name(this, "PrimaryKeyBuilder");
  }
  static [entityKind] = "SQLitePrimaryKeyBuilder";
  /** @internal */
  columns;
  /** @internal */
  name;
  constructor(columns2, name) {
    this.columns = columns2;
    this.name = name;
  }
  /** @internal */
  build(table3) {
    return new PrimaryKey2(table3, this.columns, this.name);
  }
};
var PrimaryKey2 = class {
  static {
    __name(this, "PrimaryKey");
  }
  constructor(table3, columns2, name) {
    this.table = table3;
    this.columns = columns2;
    this.name = name;
  }
  static [entityKind] = "SQLitePrimaryKey";
  columns;
  name;
  getName() {
    return this.name ?? `${this.table[SQLiteTable.Symbol.Name]}_${this.columns.map((column) => column.name).join("_")}_pk`;
  }
};

// ../node_modules/drizzle-orm/sqlite-core/utils.js
function extractUsedTable(table3) {
  if (is(table3, SQLiteTable)) {
    return [`${table3[Table.Symbol.BaseName]}`];
  }
  if (is(table3, Subquery)) {
    return table3._.usedTables ?? [];
  }
  if (is(table3, SQL)) {
    return table3.usedTables ?? [];
  }
  return [];
}
__name(extractUsedTable, "extractUsedTable");

// ../node_modules/drizzle-orm/sqlite-core/query-builders/delete.js
var SQLiteDeleteBase = class extends QueryPromise {
  static {
    __name(this, "SQLiteDeleteBase");
  }
  constructor(table3, session, dialect, withList) {
    super();
    this.table = table3;
    this.session = session;
    this.dialect = dialect;
    this.config = { table: table3, withList };
  }
  static [entityKind] = "SQLiteDelete";
  /** @internal */
  config;
  /**
   * Adds a `where` clause to the query.
   *
   * Calling this method will delete only those rows that fulfill a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/delete}
   *
   * @param where the `where` clause.
   *
   * @example
   * You can use conditional operators and `sql function` to filter the rows to be deleted.
   *
   * ```ts
   * // Delete all cars with green color
   * db.delete(cars).where(eq(cars.color, 'green'));
   * // or
   * db.delete(cars).where(sql`${cars.color} = 'green'`)
   * ```
   *
   * You can logically combine conditional operators with `and()` and `or()` operators:
   *
   * ```ts
   * // Delete all BMW cars with a green color
   * db.delete(cars).where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
   *
   * // Delete all cars with the green or blue color
   * db.delete(cars).where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
   * ```
   */
  where(where) {
    this.config.where = where;
    return this;
  }
  orderBy(...columns2) {
    if (typeof columns2[0] === "function") {
      const orderBy = columns2[0](
        new Proxy(
          this.config.table[Table.Symbol.Columns],
          new SelectionProxyHandler({ sqlAliasedBehavior: "alias", sqlBehavior: "sql" })
        )
      );
      const orderByArray = Array.isArray(orderBy) ? orderBy : [orderBy];
      this.config.orderBy = orderByArray;
    } else {
      const orderByArray = columns2;
      this.config.orderBy = orderByArray;
    }
    return this;
  }
  limit(limit) {
    this.config.limit = limit;
    return this;
  }
  returning(fields = this.table[SQLiteTable.Symbol.Columns]) {
    this.config.returning = orderSelectedFields(fields);
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildDeleteQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(isOneTimeQuery = true) {
    return this.session[isOneTimeQuery ? "prepareOneTimeQuery" : "prepareQuery"](
      this.dialect.sqlToQuery(this.getSQL()),
      this.config.returning,
      this.config.returning ? "all" : "run",
      true,
      void 0,
      {
        type: "delete",
        tables: extractUsedTable(this.config.table)
      }
    );
  }
  prepare() {
    return this._prepare(false);
  }
  run = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().run(placeholderValues);
  }, "run");
  all = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().all(placeholderValues);
  }, "all");
  get = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().get(placeholderValues);
  }, "get");
  values = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().values(placeholderValues);
  }, "values");
  async execute(placeholderValues) {
    return this._prepare().execute(placeholderValues);
  }
  $dynamic() {
    return this;
  }
};

// ../node_modules/drizzle-orm/casing.js
function toSnakeCase(input) {
  const words = input.replace(/['\u2019]/g, "").match(/[\da-z]+|[A-Z]+(?![a-z])|[A-Z][\da-z]+/g) ?? [];
  return words.map((word) => word.toLowerCase()).join("_");
}
__name(toSnakeCase, "toSnakeCase");
function toCamelCase(input) {
  const words = input.replace(/['\u2019]/g, "").match(/[\da-z]+|[A-Z]+(?![a-z])|[A-Z][\da-z]+/g) ?? [];
  return words.reduce((acc, word, i) => {
    const formattedWord = i === 0 ? word.toLowerCase() : `${word[0].toUpperCase()}${word.slice(1)}`;
    return acc + formattedWord;
  }, "");
}
__name(toCamelCase, "toCamelCase");
function noopCase(input) {
  return input;
}
__name(noopCase, "noopCase");
var CasingCache = class {
  static {
    __name(this, "CasingCache");
  }
  static [entityKind] = "CasingCache";
  /** @internal */
  cache = {};
  cachedTables = {};
  convert;
  constructor(casing) {
    this.convert = casing === "snake_case" ? toSnakeCase : casing === "camelCase" ? toCamelCase : noopCase;
  }
  getColumnCasing(column) {
    if (!column.keyAsName) return column.name;
    const schema = column.table[Table.Symbol.Schema] ?? "public";
    const tableName = column.table[Table.Symbol.OriginalName];
    const key = `${schema}.${tableName}.${column.name}`;
    if (!this.cache[key]) {
      this.cacheTable(column.table);
    }
    return this.cache[key];
  }
  cacheTable(table3) {
    const schema = table3[Table.Symbol.Schema] ?? "public";
    const tableName = table3[Table.Symbol.OriginalName];
    const tableKey = `${schema}.${tableName}`;
    if (!this.cachedTables[tableKey]) {
      for (const column of Object.values(table3[Table.Symbol.Columns])) {
        const columnKey = `${tableKey}.${column.name}`;
        this.cache[columnKey] = this.convert(column.name);
      }
      this.cachedTables[tableKey] = true;
    }
  }
  clearCache() {
    this.cache = {};
    this.cachedTables = {};
  }
};

// ../node_modules/drizzle-orm/sqlite-core/view-base.js
var SQLiteViewBase = class extends View {
  static {
    __name(this, "SQLiteViewBase");
  }
  static [entityKind] = "SQLiteViewBase";
};

// ../node_modules/drizzle-orm/sqlite-core/dialect.js
var SQLiteDialect = class {
  static {
    __name(this, "SQLiteDialect");
  }
  static [entityKind] = "SQLiteDialect";
  /** @internal */
  casing;
  constructor(config2) {
    this.casing = new CasingCache(config2?.casing);
  }
  escapeName(name) {
    return `"${name.replace(/"/g, '""')}"`;
  }
  escapeParam(_num) {
    return "?";
  }
  escapeString(str) {
    return `'${str.replace(/'/g, "''")}'`;
  }
  buildWithCTE(queries) {
    if (!queries?.length) return void 0;
    const withSqlChunks = [sql`with `];
    for (const [i, w] of queries.entries()) {
      withSqlChunks.push(sql`${sql.identifier(w._.alias)} as (${w._.sql})`);
      if (i < queries.length - 1) {
        withSqlChunks.push(sql`, `);
      }
    }
    withSqlChunks.push(sql` `);
    return sql.join(withSqlChunks);
  }
  buildDeleteQuery({
    table: table3,
    where,
    returning,
    withList,
    limit,
    orderBy
  }) {
    const withSql = this.buildWithCTE(withList);
    const returningSql = returning ? sql` returning ${this.buildSelection(returning, { isSingleTable: true })}` : void 0;
    const whereSql = where ? sql` where ${where}` : void 0;
    const orderBySql = this.buildOrderBy(orderBy);
    const limitSql = this.buildLimit(limit);
    return sql`${withSql}delete from ${table3}${whereSql}${returningSql}${orderBySql}${limitSql}`;
  }
  buildUpdateSet(table3, set) {
    const tableColumns = table3[Table.Symbol.Columns];
    const columnNames = Object.keys(tableColumns).filter(
      (colName) => set[colName] !== void 0 || tableColumns[colName]?.onUpdateFn !== void 0
    );
    const setSize = columnNames.length;
    return sql.join(
      columnNames.flatMap((colName, i) => {
        const col = tableColumns[colName];
        const onUpdateFnResult = col.onUpdateFn?.();
        const value = set[colName] ?? (is(onUpdateFnResult, SQL) ? onUpdateFnResult : sql.param(onUpdateFnResult, col));
        const res = sql`${sql.identifier(this.casing.getColumnCasing(col))} = ${value}`;
        if (i < setSize - 1) {
          return [res, sql.raw(", ")];
        }
        return [res];
      })
    );
  }
  buildUpdateQuery({
    table: table3,
    set,
    where,
    returning,
    withList,
    joins,
    from,
    limit,
    orderBy
  }) {
    const withSql = this.buildWithCTE(withList);
    const setSql = this.buildUpdateSet(table3, set);
    const fromSql = from && sql.join([sql.raw(" from "), this.buildFromTable(from)]);
    const joinsSql = this.buildJoins(joins);
    const returningSql = returning ? sql` returning ${this.buildSelection(returning, { isSingleTable: true })}` : void 0;
    const whereSql = where ? sql` where ${where}` : void 0;
    const orderBySql = this.buildOrderBy(orderBy);
    const limitSql = this.buildLimit(limit);
    return sql`${withSql}update ${table3} set ${setSql}${fromSql}${joinsSql}${whereSql}${returningSql}${orderBySql}${limitSql}`;
  }
  /**
   * Builds selection SQL with provided fields/expressions
   *
   * Examples:
   *
   * `select <selection> from`
   *
   * `insert ... returning <selection>`
   *
   * If `isSingleTable` is true, then columns won't be prefixed with table name
   */
  buildSelection(fields, { isSingleTable = false } = {}) {
    const columnsLen = fields.length;
    const chunks = fields.flatMap(({ field }, i) => {
      const chunk = [];
      if (is(field, SQL.Aliased) && field.isSelectionField) {
        chunk.push(sql.identifier(field.fieldAlias));
      } else if (is(field, SQL.Aliased) || is(field, SQL)) {
        const query = is(field, SQL.Aliased) ? field.sql : field;
        if (isSingleTable) {
          chunk.push(
            new SQL(
              query.queryChunks.map((c) => {
                if (is(c, Column)) {
                  return sql.identifier(this.casing.getColumnCasing(c));
                }
                return c;
              })
            )
          );
        } else {
          chunk.push(query);
        }
        if (is(field, SQL.Aliased)) {
          chunk.push(sql` as ${sql.identifier(field.fieldAlias)}`);
        }
      } else if (is(field, Column)) {
        const tableName = field.table[Table.Symbol.Name];
        if (field.columnType === "SQLiteNumericBigInt") {
          if (isSingleTable) {
            chunk.push(
              sql`cast(${sql.identifier(this.casing.getColumnCasing(field))} as text)`
            );
          } else {
            chunk.push(
              sql`cast(${sql.identifier(tableName)}.${sql.identifier(this.casing.getColumnCasing(field))} as text)`
            );
          }
        } else {
          if (isSingleTable) {
            chunk.push(sql.identifier(this.casing.getColumnCasing(field)));
          } else {
            chunk.push(
              sql`${sql.identifier(tableName)}.${sql.identifier(this.casing.getColumnCasing(field))}`
            );
          }
        }
      } else if (is(field, Subquery)) {
        const entries = Object.entries(field._.selectedFields);
        if (entries.length === 1) {
          const entry = entries[0][1];
          const fieldDecoder = is(entry, SQL) ? entry.decoder : is(entry, Column) ? { mapFromDriverValue: /* @__PURE__ */ __name((v) => entry.mapFromDriverValue(v), "mapFromDriverValue") } : entry.sql.decoder;
          if (fieldDecoder) field._.sql.decoder = fieldDecoder;
        }
        chunk.push(field);
      }
      if (i < columnsLen - 1) {
        chunk.push(sql`, `);
      }
      return chunk;
    });
    return sql.join(chunks);
  }
  buildJoins(joins) {
    if (!joins || joins.length === 0) {
      return void 0;
    }
    const joinsArray = [];
    if (joins) {
      for (const [index2, joinMeta] of joins.entries()) {
        if (index2 === 0) {
          joinsArray.push(sql` `);
        }
        const table3 = joinMeta.table;
        const onSql = joinMeta.on ? sql` on ${joinMeta.on}` : void 0;
        if (is(table3, SQLiteTable)) {
          const tableName = table3[SQLiteTable.Symbol.Name];
          const tableSchema = table3[SQLiteTable.Symbol.Schema];
          const origTableName = table3[SQLiteTable.Symbol.OriginalName];
          const alias = tableName === origTableName ? void 0 : joinMeta.alias;
          joinsArray.push(
            sql`${sql.raw(joinMeta.joinType)} join ${tableSchema ? sql`${sql.identifier(tableSchema)}.` : void 0}${sql.identifier(
              origTableName
            )}${alias && sql` ${sql.identifier(alias)}`}${onSql}`
          );
        } else {
          joinsArray.push(
            sql`${sql.raw(joinMeta.joinType)} join ${table3}${onSql}`
          );
        }
        if (index2 < joins.length - 1) {
          joinsArray.push(sql` `);
        }
      }
    }
    return sql.join(joinsArray);
  }
  buildLimit(limit) {
    return typeof limit === "object" || typeof limit === "number" && limit >= 0 ? sql` limit ${limit}` : void 0;
  }
  buildOrderBy(orderBy) {
    const orderByList = [];
    if (orderBy) {
      for (const [index2, orderByValue] of orderBy.entries()) {
        orderByList.push(orderByValue);
        if (index2 < orderBy.length - 1) {
          orderByList.push(sql`, `);
        }
      }
    }
    return orderByList.length > 0 ? sql` order by ${sql.join(orderByList)}` : void 0;
  }
  buildFromTable(table3) {
    if (is(table3, Table) && table3[Table.Symbol.IsAlias]) {
      return sql`${sql`${sql.identifier(table3[Table.Symbol.Schema] ?? "")}.`.if(table3[Table.Symbol.Schema])}${sql.identifier(
        table3[Table.Symbol.OriginalName]
      )} ${sql.identifier(table3[Table.Symbol.Name])}`;
    }
    return table3;
  }
  buildSelectQuery({
    withList,
    fields,
    fieldsFlat,
    where,
    having,
    table: table3,
    joins,
    orderBy,
    groupBy,
    limit,
    offset,
    distinct,
    setOperators
  }) {
    const fieldsList = fieldsFlat ?? orderSelectedFields(fields);
    for (const f of fieldsList) {
      if (is(f.field, Column) && getTableName(f.field.table) !== (is(table3, Subquery) ? table3._.alias : is(table3, SQLiteViewBase) ? table3[ViewBaseConfig].name : is(table3, SQL) ? void 0 : getTableName(table3)) && !((table22) => joins?.some(
        ({ alias }) => alias === (table22[Table.Symbol.IsAlias] ? getTableName(table22) : table22[Table.Symbol.BaseName])
      ))(f.field.table)) {
        const tableName = getTableName(f.field.table);
        throw new Error(
          `Your "${f.path.join(
            "->"
          )}" field references a column "${tableName}"."${f.field.name}", but the table "${tableName}" is not part of the query! Did you forget to join it?`
        );
      }
    }
    const isSingleTable = !joins || joins.length === 0;
    const withSql = this.buildWithCTE(withList);
    const distinctSql = distinct ? sql` distinct` : void 0;
    const selection = this.buildSelection(fieldsList, { isSingleTable });
    const tableSql = this.buildFromTable(table3);
    const joinsSql = this.buildJoins(joins);
    const whereSql = where ? sql` where ${where}` : void 0;
    const havingSql = having ? sql` having ${having}` : void 0;
    const groupByList = [];
    if (groupBy) {
      for (const [index2, groupByValue] of groupBy.entries()) {
        groupByList.push(groupByValue);
        if (index2 < groupBy.length - 1) {
          groupByList.push(sql`, `);
        }
      }
    }
    const groupBySql = groupByList.length > 0 ? sql` group by ${sql.join(groupByList)}` : void 0;
    const orderBySql = this.buildOrderBy(orderBy);
    const limitSql = this.buildLimit(limit);
    const offsetSql = offset ? sql` offset ${offset}` : void 0;
    const finalQuery = sql`${withSql}select${distinctSql} ${selection} from ${tableSql}${joinsSql}${whereSql}${groupBySql}${havingSql}${orderBySql}${limitSql}${offsetSql}`;
    if (setOperators.length > 0) {
      return this.buildSetOperations(finalQuery, setOperators);
    }
    return finalQuery;
  }
  buildSetOperations(leftSelect, setOperators) {
    const [setOperator, ...rest] = setOperators;
    if (!setOperator) {
      throw new Error("Cannot pass undefined values to any set operator");
    }
    if (rest.length === 0) {
      return this.buildSetOperationQuery({ leftSelect, setOperator });
    }
    return this.buildSetOperations(
      this.buildSetOperationQuery({ leftSelect, setOperator }),
      rest
    );
  }
  buildSetOperationQuery({
    leftSelect,
    setOperator: { type, isAll, rightSelect, limit, orderBy, offset }
  }) {
    const leftChunk = sql`${leftSelect.getSQL()} `;
    const rightChunk = sql`${rightSelect.getSQL()}`;
    let orderBySql;
    if (orderBy && orderBy.length > 0) {
      const orderByValues = [];
      for (const singleOrderBy of orderBy) {
        if (is(singleOrderBy, SQLiteColumn)) {
          orderByValues.push(sql.identifier(singleOrderBy.name));
        } else if (is(singleOrderBy, SQL)) {
          for (let i = 0; i < singleOrderBy.queryChunks.length; i++) {
            const chunk = singleOrderBy.queryChunks[i];
            if (is(chunk, SQLiteColumn)) {
              singleOrderBy.queryChunks[i] = sql.identifier(
                this.casing.getColumnCasing(chunk)
              );
            }
          }
          orderByValues.push(sql`${singleOrderBy}`);
        } else {
          orderByValues.push(sql`${singleOrderBy}`);
        }
      }
      orderBySql = sql` order by ${sql.join(orderByValues, sql`, `)}`;
    }
    const limitSql = typeof limit === "object" || typeof limit === "number" && limit >= 0 ? sql` limit ${limit}` : void 0;
    const operatorChunk = sql.raw(`${type} ${isAll ? "all " : ""}`);
    const offsetSql = offset ? sql` offset ${offset}` : void 0;
    return sql`${leftChunk}${operatorChunk}${rightChunk}${orderBySql}${limitSql}${offsetSql}`;
  }
  buildInsertQuery({
    table: table3,
    values: valuesOrSelect,
    onConflict,
    returning,
    withList,
    select
  }) {
    const valuesSqlList = [];
    const columns2 = table3[Table.Symbol.Columns];
    const colEntries = Object.entries(columns2).filter(
      ([_, col]) => !col.shouldDisableInsert()
    );
    const insertOrder = colEntries.map(([, column]) => sql.identifier(this.casing.getColumnCasing(column)));
    if (select) {
      const select2 = valuesOrSelect;
      if (is(select2, SQL)) {
        valuesSqlList.push(select2);
      } else {
        valuesSqlList.push(select2.getSQL());
      }
    } else {
      const values2 = valuesOrSelect;
      valuesSqlList.push(sql.raw("values "));
      for (const [valueIndex, value] of values2.entries()) {
        const valueList = [];
        for (const [fieldName, col] of colEntries) {
          const colValue = value[fieldName];
          if (colValue === void 0 || is(colValue, Param) && colValue.value === void 0) {
            let defaultValue;
            if (col.default !== null && col.default !== void 0) {
              defaultValue = is(col.default, SQL) ? col.default : sql.param(col.default, col);
            } else if (col.defaultFn !== void 0) {
              const defaultFnResult = col.defaultFn();
              defaultValue = is(defaultFnResult, SQL) ? defaultFnResult : sql.param(defaultFnResult, col);
            } else if (!col.default && col.onUpdateFn !== void 0) {
              const onUpdateFnResult = col.onUpdateFn();
              defaultValue = is(onUpdateFnResult, SQL) ? onUpdateFnResult : sql.param(onUpdateFnResult, col);
            } else {
              defaultValue = sql`null`;
            }
            valueList.push(defaultValue);
          } else {
            valueList.push(colValue);
          }
        }
        valuesSqlList.push(valueList);
        if (valueIndex < values2.length - 1) {
          valuesSqlList.push(sql`, `);
        }
      }
    }
    const withSql = this.buildWithCTE(withList);
    const valuesSql = sql.join(valuesSqlList);
    const returningSql = returning ? sql` returning ${this.buildSelection(returning, { isSingleTable: true })}` : void 0;
    const onConflictSql = onConflict?.length ? sql.join(onConflict) : void 0;
    return sql`${withSql}insert into ${table3} ${insertOrder} ${valuesSql}${onConflictSql}${returningSql}`;
  }
  sqlToQuery(sql2, invokeSource) {
    return sql2.toQuery({
      casing: this.casing,
      escapeName: this.escapeName,
      escapeParam: this.escapeParam,
      escapeString: this.escapeString,
      invokeSource
    });
  }
  buildRelationalQuery({
    fullSchema,
    schema,
    tableNamesMap,
    table: table3,
    tableConfig,
    queryConfig: config2,
    tableAlias,
    nestedQueryRelation,
    joinOn
  }) {
    let selection = [];
    let limit, offset, orderBy = [], where;
    const joins = [];
    if (config2 === true) {
      const selectionEntries = Object.entries(tableConfig.columns);
      selection = selectionEntries.map(([key, value]) => ({
        dbKey: value.name,
        tsKey: key,
        field: aliasedTableColumn(value, tableAlias),
        relationTableTsKey: void 0,
        isJson: false,
        selection: []
      }));
    } else {
      const aliasedColumns = Object.fromEntries(
        Object.entries(tableConfig.columns).map(([key, value]) => [
          key,
          aliasedTableColumn(value, tableAlias)
        ])
      );
      if (config2.where) {
        const whereSql = typeof config2.where === "function" ? config2.where(aliasedColumns, getOperators()) : config2.where;
        where = whereSql && mapColumnsInSQLToAlias(whereSql, tableAlias);
      }
      const fieldsSelection = [];
      let selectedColumns = [];
      if (config2.columns) {
        let isIncludeMode = false;
        for (const [field, value] of Object.entries(config2.columns)) {
          if (value === void 0) {
            continue;
          }
          if (field in tableConfig.columns) {
            if (!isIncludeMode && value === true) {
              isIncludeMode = true;
            }
            selectedColumns.push(field);
          }
        }
        if (selectedColumns.length > 0) {
          selectedColumns = isIncludeMode ? selectedColumns.filter((c) => config2.columns?.[c] === true) : Object.keys(tableConfig.columns).filter(
            (key) => !selectedColumns.includes(key)
          );
        }
      } else {
        selectedColumns = Object.keys(tableConfig.columns);
      }
      for (const field of selectedColumns) {
        const column = tableConfig.columns[field];
        fieldsSelection.push({ tsKey: field, value: column });
      }
      let selectedRelations = [];
      if (config2.with) {
        selectedRelations = Object.entries(config2.with).filter(
          (entry) => !!entry[1]
        ).map(([tsKey, queryConfig]) => ({
          tsKey,
          queryConfig,
          relation: tableConfig.relations[tsKey]
        }));
      }
      let extras;
      if (config2.extras) {
        extras = typeof config2.extras === "function" ? config2.extras(aliasedColumns, { sql }) : config2.extras;
        for (const [tsKey, value] of Object.entries(extras)) {
          fieldsSelection.push({
            tsKey,
            value: mapColumnsInAliasedSQLToAlias(value, tableAlias)
          });
        }
      }
      for (const { tsKey, value } of fieldsSelection) {
        selection.push({
          dbKey: is(value, SQL.Aliased) ? value.fieldAlias : tableConfig.columns[tsKey].name,
          tsKey,
          field: is(value, Column) ? aliasedTableColumn(value, tableAlias) : value,
          relationTableTsKey: void 0,
          isJson: false,
          selection: []
        });
      }
      let orderByOrig = typeof config2.orderBy === "function" ? config2.orderBy(aliasedColumns, getOrderByOperators()) : config2.orderBy ?? [];
      if (!Array.isArray(orderByOrig)) {
        orderByOrig = [orderByOrig];
      }
      orderBy = orderByOrig.map((orderByValue) => {
        if (is(orderByValue, Column)) {
          return aliasedTableColumn(orderByValue, tableAlias);
        }
        return mapColumnsInSQLToAlias(orderByValue, tableAlias);
      });
      limit = config2.limit;
      offset = config2.offset;
      for (const {
        tsKey: selectedRelationTsKey,
        queryConfig: selectedRelationConfigValue,
        relation
      } of selectedRelations) {
        const normalizedRelation = normalizeRelation(
          schema,
          tableNamesMap,
          relation
        );
        const relationTableName = getTableUniqueName(relation.referencedTable);
        const relationTableTsName = tableNamesMap[relationTableName];
        const relationTableAlias = `${tableAlias}_${selectedRelationTsKey}`;
        const joinOn2 = and(
          ...normalizedRelation.fields.map(
            (field2, i) => eq(
              aliasedTableColumn(
                normalizedRelation.references[i],
                relationTableAlias
              ),
              aliasedTableColumn(field2, tableAlias)
            )
          )
        );
        const builtRelation = this.buildRelationalQuery({
          fullSchema,
          schema,
          tableNamesMap,
          table: fullSchema[relationTableTsName],
          tableConfig: schema[relationTableTsName],
          queryConfig: is(relation, One) ? selectedRelationConfigValue === true ? { limit: 1 } : { ...selectedRelationConfigValue, limit: 1 } : selectedRelationConfigValue,
          tableAlias: relationTableAlias,
          joinOn: joinOn2,
          nestedQueryRelation: relation
        });
        const field = sql`(${builtRelation.sql})`.as(selectedRelationTsKey);
        selection.push({
          dbKey: selectedRelationTsKey,
          tsKey: selectedRelationTsKey,
          field,
          relationTableTsKey: relationTableTsName,
          isJson: true,
          selection: builtRelation.selection
        });
      }
    }
    if (selection.length === 0) {
      throw new DrizzleError({
        message: `No fields selected for table "${tableConfig.tsName}" ("${tableAlias}"). You need to have at least one item in "columns", "with" or "extras". If you need to select all columns, omit the "columns" key or set it to undefined.`
      });
    }
    let result;
    where = and(joinOn, where);
    if (nestedQueryRelation) {
      let field = sql`json_array(${sql.join(
        selection.map(
          ({ field: field2 }) => is(field2, SQLiteColumn) ? sql.identifier(this.casing.getColumnCasing(field2)) : is(field2, SQL.Aliased) ? field2.sql : field2
        ),
        sql`, `
      )})`;
      if (is(nestedQueryRelation, Many)) {
        field = sql`coalesce(json_group_array(${field}), json_array())`;
      }
      const nestedSelection = [
        {
          dbKey: "data",
          tsKey: "data",
          field: field.as("data"),
          isJson: true,
          relationTableTsKey: tableConfig.tsName,
          selection
        }
      ];
      const needsSubquery = limit !== void 0 || offset !== void 0 || orderBy.length > 0;
      if (needsSubquery) {
        result = this.buildSelectQuery({
          table: aliasedTable(table3, tableAlias),
          fields: {},
          fieldsFlat: [
            {
              path: [],
              field: sql.raw("*")
            }
          ],
          where,
          limit,
          offset,
          orderBy,
          setOperators: []
        });
        where = void 0;
        limit = void 0;
        offset = void 0;
        orderBy = void 0;
      } else {
        result = aliasedTable(table3, tableAlias);
      }
      result = this.buildSelectQuery({
        table: is(result, SQLiteTable) ? result : new Subquery(result, {}, tableAlias),
        fields: {},
        fieldsFlat: nestedSelection.map(({ field: field2 }) => ({
          path: [],
          field: is(field2, Column) ? aliasedTableColumn(field2, tableAlias) : field2
        })),
        joins,
        where,
        limit,
        offset,
        orderBy,
        setOperators: []
      });
    } else {
      result = this.buildSelectQuery({
        table: aliasedTable(table3, tableAlias),
        fields: {},
        fieldsFlat: selection.map(({ field }) => ({
          path: [],
          field: is(field, Column) ? aliasedTableColumn(field, tableAlias) : field
        })),
        joins,
        where,
        limit,
        offset,
        orderBy,
        setOperators: []
      });
    }
    return {
      tableTsKey: tableConfig.tsName,
      sql: result,
      selection
    };
  }
};
var SQLiteSyncDialect = class extends SQLiteDialect {
  static {
    __name(this, "SQLiteSyncDialect");
  }
  static [entityKind] = "SQLiteSyncDialect";
  migrate(migrations, session, config2) {
    const migrationsTable = config2 === void 0 ? "__drizzle_migrations" : typeof config2 === "string" ? "__drizzle_migrations" : config2.migrationsTable ?? "__drizzle_migrations";
    const migrationTableCreate = sql`
			CREATE TABLE IF NOT EXISTS ${sql.identifier(migrationsTable)} (
				id SERIAL PRIMARY KEY,
				hash text NOT NULL,
				created_at numeric
			)
		`;
    session.run(migrationTableCreate);
    const dbMigrations = session.values(
      sql`SELECT id, hash, created_at FROM ${sql.identifier(migrationsTable)} ORDER BY created_at DESC LIMIT 1`
    );
    const lastDbMigration = dbMigrations[0] ?? void 0;
    session.run(sql`BEGIN`);
    try {
      for (const migration of migrations) {
        if (!lastDbMigration || Number(lastDbMigration[2]) < migration.folderMillis) {
          for (const stmt of migration.sql) {
            session.run(sql.raw(stmt));
          }
          session.run(
            sql`INSERT INTO ${sql.identifier(
              migrationsTable
            )} ("hash", "created_at") VALUES(${migration.hash}, ${migration.folderMillis})`
          );
        }
      }
      session.run(sql`COMMIT`);
    } catch (e) {
      session.run(sql`ROLLBACK`);
      throw e;
    }
  }
};
var SQLiteAsyncDialect = class extends SQLiteDialect {
  static {
    __name(this, "SQLiteAsyncDialect");
  }
  static [entityKind] = "SQLiteAsyncDialect";
  async migrate(migrations, session, config2) {
    const migrationsTable = config2 === void 0 ? "__drizzle_migrations" : typeof config2 === "string" ? "__drizzle_migrations" : config2.migrationsTable ?? "__drizzle_migrations";
    const migrationTableCreate = sql`
			CREATE TABLE IF NOT EXISTS ${sql.identifier(migrationsTable)} (
				id SERIAL PRIMARY KEY,
				hash text NOT NULL,
				created_at numeric
			)
		`;
    await session.run(migrationTableCreate);
    const dbMigrations = await session.values(
      sql`SELECT id, hash, created_at FROM ${sql.identifier(migrationsTable)} ORDER BY created_at DESC LIMIT 1`
    );
    const lastDbMigration = dbMigrations[0] ?? void 0;
    await session.transaction(async (tx) => {
      for (const migration of migrations) {
        if (!lastDbMigration || Number(lastDbMigration[2]) < migration.folderMillis) {
          for (const stmt of migration.sql) {
            await tx.run(sql.raw(stmt));
          }
          await tx.run(
            sql`INSERT INTO ${sql.identifier(
              migrationsTable
            )} ("hash", "created_at") VALUES(${migration.hash}, ${migration.folderMillis})`
          );
        }
      }
    });
  }
};

// ../node_modules/drizzle-orm/query-builders/query-builder.js
var TypedQueryBuilder = class {
  static {
    __name(this, "TypedQueryBuilder");
  }
  static [entityKind] = "TypedQueryBuilder";
  /** @internal */
  getSelectedFields() {
    return this._.selectedFields;
  }
};

// ../node_modules/drizzle-orm/sqlite-core/query-builders/select.js
var SQLiteSelectBuilder = class {
  static {
    __name(this, "SQLiteSelectBuilder");
  }
  static [entityKind] = "SQLiteSelectBuilder";
  fields;
  session;
  dialect;
  withList;
  distinct;
  constructor(config2) {
    this.fields = config2.fields;
    this.session = config2.session;
    this.dialect = config2.dialect;
    this.withList = config2.withList;
    this.distinct = config2.distinct;
  }
  from(source) {
    const isPartialSelect = !!this.fields;
    let fields;
    if (this.fields) {
      fields = this.fields;
    } else if (is(source, Subquery)) {
      fields = Object.fromEntries(
        Object.keys(source._.selectedFields).map((key) => [key, source[key]])
      );
    } else if (is(source, SQLiteViewBase)) {
      fields = source[ViewBaseConfig].selectedFields;
    } else if (is(source, SQL)) {
      fields = {};
    } else {
      fields = getTableColumns(source);
    }
    return new SQLiteSelectBase({
      table: source,
      fields,
      isPartialSelect,
      session: this.session,
      dialect: this.dialect,
      withList: this.withList,
      distinct: this.distinct
    });
  }
};
var SQLiteSelectQueryBuilderBase = class extends TypedQueryBuilder {
  static {
    __name(this, "SQLiteSelectQueryBuilderBase");
  }
  static [entityKind] = "SQLiteSelectQueryBuilder";
  _;
  /** @internal */
  config;
  joinsNotNullableMap;
  tableName;
  isPartialSelect;
  session;
  dialect;
  cacheConfig = void 0;
  usedTables = /* @__PURE__ */ new Set();
  constructor({ table: table3, fields, isPartialSelect, session, dialect, withList, distinct }) {
    super();
    this.config = {
      withList,
      table: table3,
      fields: { ...fields },
      distinct,
      setOperators: []
    };
    this.isPartialSelect = isPartialSelect;
    this.session = session;
    this.dialect = dialect;
    this._ = {
      selectedFields: fields,
      config: this.config
    };
    this.tableName = getTableLikeName(table3);
    this.joinsNotNullableMap = typeof this.tableName === "string" ? { [this.tableName]: true } : {};
    for (const item of extractUsedTable(table3)) this.usedTables.add(item);
  }
  /** @internal */
  getUsedTables() {
    return [...this.usedTables];
  }
  createJoin(joinType) {
    return (table3, on2) => {
      const baseTableName = this.tableName;
      const tableName = getTableLikeName(table3);
      for (const item of extractUsedTable(table3)) this.usedTables.add(item);
      if (typeof tableName === "string" && this.config.joins?.some((join) => join.alias === tableName)) {
        throw new Error(`Alias "${tableName}" is already used in this query`);
      }
      if (!this.isPartialSelect) {
        if (Object.keys(this.joinsNotNullableMap).length === 1 && typeof baseTableName === "string") {
          this.config.fields = {
            [baseTableName]: this.config.fields
          };
        }
        if (typeof tableName === "string" && !is(table3, SQL)) {
          const selection = is(table3, Subquery) ? table3._.selectedFields : is(table3, View) ? table3[ViewBaseConfig].selectedFields : table3[Table.Symbol.Columns];
          this.config.fields[tableName] = selection;
        }
      }
      if (typeof on2 === "function") {
        on2 = on2(
          new Proxy(
            this.config.fields,
            new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
          )
        );
      }
      if (!this.config.joins) {
        this.config.joins = [];
      }
      this.config.joins.push({ on: on2, table: table3, joinType, alias: tableName });
      if (typeof tableName === "string") {
        switch (joinType) {
          case "left": {
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
          case "right": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "cross":
          case "inner": {
            this.joinsNotNullableMap[tableName] = true;
            break;
          }
          case "full": {
            this.joinsNotNullableMap = Object.fromEntries(
              Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false])
            );
            this.joinsNotNullableMap[tableName] = false;
            break;
          }
        }
      }
      return this;
    };
  }
  /**
   * Executes a `left join` operation by adding another table to the current query.
   *
   * Calling this method associates each row of the table with the corresponding row from the joined table, if a match is found. If no matching row exists, it sets all columns of the joined table to null.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#left-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User; pets: Pet | null; }[] = await db.select()
   *   .from(users)
   *   .leftJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number; petId: number | null; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .leftJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  leftJoin = this.createJoin("left");
  /**
   * Executes a `right join` operation by adding another table to the current query.
   *
   * Calling this method associates each row of the joined table with the corresponding row from the main table, if a match is found. If no matching row exists, it sets all columns of the main table to null.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#right-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User | null; pets: Pet; }[] = await db.select()
   *   .from(users)
   *   .rightJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number | null; petId: number; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .rightJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  rightJoin = this.createJoin("right");
  /**
   * Executes an `inner join` operation, creating a new table by combining rows from two tables that have matching values.
   *
   * Calling this method retrieves rows that have corresponding entries in both joined tables. Rows without matching entries in either table are excluded, resulting in a table that includes only matching pairs.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#inner-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User; pets: Pet; }[] = await db.select()
   *   .from(users)
   *   .innerJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number; petId: number; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .innerJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  innerJoin = this.createJoin("inner");
  /**
   * Executes a `full join` operation by combining rows from two tables into a new table.
   *
   * Calling this method retrieves all rows from both main and joined tables, merging rows with matching values and filling in `null` for non-matching columns.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#full-join}
   *
   * @param table the table to join.
   * @param on the `on` clause.
   *
   * @example
   *
   * ```ts
   * // Select all users and their pets
   * const usersWithPets: { user: User | null; pets: Pet | null; }[] = await db.select()
   *   .from(users)
   *   .fullJoin(pets, eq(users.id, pets.ownerId))
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number | null; petId: number | null; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .fullJoin(pets, eq(users.id, pets.ownerId))
   * ```
   */
  fullJoin = this.createJoin("full");
  /**
   * Executes a `cross join` operation by combining rows from two tables into a new table.
   *
   * Calling this method retrieves all rows from both main and joined tables, merging all rows from each table.
   *
   * See docs: {@link https://orm.drizzle.team/docs/joins#cross-join}
   *
   * @param table the table to join.
   *
   * @example
   *
   * ```ts
   * // Select all users, each user with every pet
   * const usersWithPets: { user: User; pets: Pet; }[] = await db.select()
   *   .from(users)
   *   .crossJoin(pets)
   *
   * // Select userId and petId
   * const usersIdsAndPetIds: { userId: number; petId: number; }[] = await db.select({
   *   userId: users.id,
   *   petId: pets.id,
   * })
   *   .from(users)
   *   .crossJoin(pets)
   * ```
   */
  crossJoin = this.createJoin("cross");
  createSetOperator(type, isAll) {
    return (rightSelection) => {
      const rightSelect = typeof rightSelection === "function" ? rightSelection(getSQLiteSetOperators()) : rightSelection;
      if (!haveSameKeys(this.getSelectedFields(), rightSelect.getSelectedFields())) {
        throw new Error(
          "Set operator error (union / intersect / except): selected fields are not the same or are in a different order"
        );
      }
      this.config.setOperators.push({ type, isAll, rightSelect });
      return this;
    };
  }
  /**
   * Adds `union` set operator to the query.
   *
   * Calling this method will combine the result sets of the `select` statements and remove any duplicate rows that appear across them.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#union}
   *
   * @example
   *
   * ```ts
   * // Select all unique names from customers and users tables
   * await db.select({ name: users.name })
   *   .from(users)
   *   .union(
   *     db.select({ name: customers.name }).from(customers)
   *   );
   * // or
   * import { union } from 'drizzle-orm/sqlite-core'
   *
   * await union(
   *   db.select({ name: users.name }).from(users),
   *   db.select({ name: customers.name }).from(customers)
   * );
   * ```
   */
  union = this.createSetOperator("union", false);
  /**
   * Adds `union all` set operator to the query.
   *
   * Calling this method will combine the result-set of the `select` statements and keep all duplicate rows that appear across them.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#union-all}
   *
   * @example
   *
   * ```ts
   * // Select all transaction ids from both online and in-store sales
   * await db.select({ transaction: onlineSales.transactionId })
   *   .from(onlineSales)
   *   .unionAll(
   *     db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
   *   );
   * // or
   * import { unionAll } from 'drizzle-orm/sqlite-core'
   *
   * await unionAll(
   *   db.select({ transaction: onlineSales.transactionId }).from(onlineSales),
   *   db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
   * );
   * ```
   */
  unionAll = this.createSetOperator("union", true);
  /**
   * Adds `intersect` set operator to the query.
   *
   * Calling this method will retain only the rows that are present in both result sets and eliminate duplicates.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#intersect}
   *
   * @example
   *
   * ```ts
   * // Select course names that are offered in both departments A and B
   * await db.select({ courseName: depA.courseName })
   *   .from(depA)
   *   .intersect(
   *     db.select({ courseName: depB.courseName }).from(depB)
   *   );
   * // or
   * import { intersect } from 'drizzle-orm/sqlite-core'
   *
   * await intersect(
   *   db.select({ courseName: depA.courseName }).from(depA),
   *   db.select({ courseName: depB.courseName }).from(depB)
   * );
   * ```
   */
  intersect = this.createSetOperator("intersect", false);
  /**
   * Adds `except` set operator to the query.
   *
   * Calling this method will retrieve all unique rows from the left query, except for the rows that are present in the result set of the right query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/set-operations#except}
   *
   * @example
   *
   * ```ts
   * // Select all courses offered in department A but not in department B
   * await db.select({ courseName: depA.courseName })
   *   .from(depA)
   *   .except(
   *     db.select({ courseName: depB.courseName }).from(depB)
   *   );
   * // or
   * import { except } from 'drizzle-orm/sqlite-core'
   *
   * await except(
   *   db.select({ courseName: depA.courseName }).from(depA),
   *   db.select({ courseName: depB.courseName }).from(depB)
   * );
   * ```
   */
  except = this.createSetOperator("except", false);
  /** @internal */
  addSetOperators(setOperators) {
    this.config.setOperators.push(...setOperators);
    return this;
  }
  /**
   * Adds a `where` clause to the query.
   *
   * Calling this method will select only those rows that fulfill a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#filtering}
   *
   * @param where the `where` clause.
   *
   * @example
   * You can use conditional operators and `sql function` to filter the rows to be selected.
   *
   * ```ts
   * // Select all cars with green color
   * await db.select().from(cars).where(eq(cars.color, 'green'));
   * // or
   * await db.select().from(cars).where(sql`${cars.color} = 'green'`)
   * ```
   *
   * You can logically combine conditional operators with `and()` and `or()` operators:
   *
   * ```ts
   * // Select all BMW cars with a green color
   * await db.select().from(cars).where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
   *
   * // Select all cars with the green or blue color
   * await db.select().from(cars).where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
   * ```
   */
  where(where) {
    if (typeof where === "function") {
      where = where(
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
        )
      );
    }
    this.config.where = where;
    return this;
  }
  /**
   * Adds a `having` clause to the query.
   *
   * Calling this method will select only those rows that fulfill a specified condition. It is typically used with aggregate functions to filter the aggregated data based on a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#aggregations}
   *
   * @param having the `having` clause.
   *
   * @example
   *
   * ```ts
   * // Select all brands with more than one car
   * await db.select({
   * 	brand: cars.brand,
   * 	count: sql<number>`cast(count(${cars.id}) as int)`,
   * })
   *   .from(cars)
   *   .groupBy(cars.brand)
   *   .having(({ count }) => gt(count, 1));
   * ```
   */
  having(having) {
    if (typeof having === "function") {
      having = having(
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
        )
      );
    }
    this.config.having = having;
    return this;
  }
  groupBy(...columns2) {
    if (typeof columns2[0] === "function") {
      const groupBy = columns2[0](
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "alias", sqlBehavior: "sql" })
        )
      );
      this.config.groupBy = Array.isArray(groupBy) ? groupBy : [groupBy];
    } else {
      this.config.groupBy = columns2;
    }
    return this;
  }
  orderBy(...columns2) {
    if (typeof columns2[0] === "function") {
      const orderBy = columns2[0](
        new Proxy(
          this.config.fields,
          new SelectionProxyHandler({ sqlAliasedBehavior: "alias", sqlBehavior: "sql" })
        )
      );
      const orderByArray = Array.isArray(orderBy) ? orderBy : [orderBy];
      if (this.config.setOperators.length > 0) {
        this.config.setOperators.at(-1).orderBy = orderByArray;
      } else {
        this.config.orderBy = orderByArray;
      }
    } else {
      const orderByArray = columns2;
      if (this.config.setOperators.length > 0) {
        this.config.setOperators.at(-1).orderBy = orderByArray;
      } else {
        this.config.orderBy = orderByArray;
      }
    }
    return this;
  }
  /**
   * Adds a `limit` clause to the query.
   *
   * Calling this method will set the maximum number of rows that will be returned by this query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#limit--offset}
   *
   * @param limit the `limit` clause.
   *
   * @example
   *
   * ```ts
   * // Get the first 10 people from this query.
   * await db.select().from(people).limit(10);
   * ```
   */
  limit(limit) {
    if (this.config.setOperators.length > 0) {
      this.config.setOperators.at(-1).limit = limit;
    } else {
      this.config.limit = limit;
    }
    return this;
  }
  /**
   * Adds an `offset` clause to the query.
   *
   * Calling this method will skip a number of rows when returning results from this query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#limit--offset}
   *
   * @param offset the `offset` clause.
   *
   * @example
   *
   * ```ts
   * // Get the 10th-20th people from this query.
   * await db.select().from(people).offset(10).limit(10);
   * ```
   */
  offset(offset) {
    if (this.config.setOperators.length > 0) {
      this.config.setOperators.at(-1).offset = offset;
    } else {
      this.config.offset = offset;
    }
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildSelectQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  as(alias) {
    const usedTables = [];
    usedTables.push(...extractUsedTable(this.config.table));
    if (this.config.joins) {
      for (const it of this.config.joins) usedTables.push(...extractUsedTable(it.table));
    }
    return new Proxy(
      new Subquery(this.getSQL(), this.config.fields, alias, false, [...new Set(usedTables)]),
      new SelectionProxyHandler({ alias, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
    );
  }
  /** @internal */
  getSelectedFields() {
    return new Proxy(
      this.config.fields,
      new SelectionProxyHandler({ alias: this.tableName, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
    );
  }
  $dynamic() {
    return this;
  }
};
var SQLiteSelectBase = class extends SQLiteSelectQueryBuilderBase {
  static {
    __name(this, "SQLiteSelectBase");
  }
  static [entityKind] = "SQLiteSelect";
  /** @internal */
  _prepare(isOneTimeQuery = true) {
    if (!this.session) {
      throw new Error("Cannot execute a query on a query builder. Please use a database instance instead.");
    }
    const fieldsList = orderSelectedFields(this.config.fields);
    const query = this.session[isOneTimeQuery ? "prepareOneTimeQuery" : "prepareQuery"](
      this.dialect.sqlToQuery(this.getSQL()),
      fieldsList,
      "all",
      true,
      void 0,
      {
        type: "select",
        tables: [...this.usedTables]
      },
      this.cacheConfig
    );
    query.joinsNotNullableMap = this.joinsNotNullableMap;
    return query;
  }
  $withCache(config2) {
    this.cacheConfig = config2 === void 0 ? { config: {}, enable: true, autoInvalidate: true } : config2 === false ? { enable: false } : { enable: true, autoInvalidate: true, ...config2 };
    return this;
  }
  prepare() {
    return this._prepare(false);
  }
  run = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().run(placeholderValues);
  }, "run");
  all = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().all(placeholderValues);
  }, "all");
  get = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().get(placeholderValues);
  }, "get");
  values = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().values(placeholderValues);
  }, "values");
  async execute() {
    return this.all();
  }
};
applyMixins(SQLiteSelectBase, [QueryPromise]);
function createSetOperator(type, isAll) {
  return (leftSelect, rightSelect, ...restSelects) => {
    const setOperators = [rightSelect, ...restSelects].map((select) => ({
      type,
      isAll,
      rightSelect: select
    }));
    for (const setOperator of setOperators) {
      if (!haveSameKeys(leftSelect.getSelectedFields(), setOperator.rightSelect.getSelectedFields())) {
        throw new Error(
          "Set operator error (union / intersect / except): selected fields are not the same or are in a different order"
        );
      }
    }
    return leftSelect.addSetOperators(setOperators);
  };
}
__name(createSetOperator, "createSetOperator");
var getSQLiteSetOperators = /* @__PURE__ */ __name(() => ({
  union,
  unionAll,
  intersect,
  except
}), "getSQLiteSetOperators");
var union = createSetOperator("union", false);
var unionAll = createSetOperator("union", true);
var intersect = createSetOperator("intersect", false);
var except = createSetOperator("except", false);

// ../node_modules/drizzle-orm/sqlite-core/query-builders/query-builder.js
var QueryBuilder = class {
  static {
    __name(this, "QueryBuilder");
  }
  static [entityKind] = "SQLiteQueryBuilder";
  dialect;
  dialectConfig;
  constructor(dialect) {
    this.dialect = is(dialect, SQLiteDialect) ? dialect : void 0;
    this.dialectConfig = is(dialect, SQLiteDialect) ? void 0 : dialect;
  }
  $with = /* @__PURE__ */ __name((alias, selection) => {
    const queryBuilder = this;
    const as = /* @__PURE__ */ __name((qb) => {
      if (typeof qb === "function") {
        qb = qb(queryBuilder);
      }
      return new Proxy(
        new WithSubquery(
          qb.getSQL(),
          selection ?? ("getSelectedFields" in qb ? qb.getSelectedFields() ?? {} : {}),
          alias,
          true
        ),
        new SelectionProxyHandler({ alias, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
      );
    }, "as");
    return { as };
  }, "$with");
  with(...queries) {
    const self = this;
    function select(fields) {
      return new SQLiteSelectBuilder({
        fields: fields ?? void 0,
        session: void 0,
        dialect: self.getDialect(),
        withList: queries
      });
    }
    __name(select, "select");
    function selectDistinct(fields) {
      return new SQLiteSelectBuilder({
        fields: fields ?? void 0,
        session: void 0,
        dialect: self.getDialect(),
        withList: queries,
        distinct: true
      });
    }
    __name(selectDistinct, "selectDistinct");
    return { select, selectDistinct };
  }
  select(fields) {
    return new SQLiteSelectBuilder({ fields: fields ?? void 0, session: void 0, dialect: this.getDialect() });
  }
  selectDistinct(fields) {
    return new SQLiteSelectBuilder({
      fields: fields ?? void 0,
      session: void 0,
      dialect: this.getDialect(),
      distinct: true
    });
  }
  // Lazy load dialect to avoid circular dependency
  getDialect() {
    if (!this.dialect) {
      this.dialect = new SQLiteSyncDialect(this.dialectConfig);
    }
    return this.dialect;
  }
};

// ../node_modules/drizzle-orm/sqlite-core/query-builders/insert.js
var SQLiteInsertBuilder = class {
  static {
    __name(this, "SQLiteInsertBuilder");
  }
  constructor(table3, session, dialect, withList) {
    this.table = table3;
    this.session = session;
    this.dialect = dialect;
    this.withList = withList;
  }
  static [entityKind] = "SQLiteInsertBuilder";
  values(values2) {
    values2 = Array.isArray(values2) ? values2 : [values2];
    if (values2.length === 0) {
      throw new Error("values() must be called with at least one value");
    }
    const mappedValues = values2.map((entry) => {
      const result = {};
      const cols = this.table[Table.Symbol.Columns];
      for (const colKey of Object.keys(entry)) {
        const colValue = entry[colKey];
        result[colKey] = is(colValue, SQL) ? colValue : new Param(colValue, cols[colKey]);
      }
      return result;
    });
    return new SQLiteInsertBase(this.table, mappedValues, this.session, this.dialect, this.withList);
  }
  select(selectQuery) {
    const select = typeof selectQuery === "function" ? selectQuery(new QueryBuilder()) : selectQuery;
    if (!is(select, SQL) && !haveSameKeys(this.table[Columns], select._.selectedFields)) {
      throw new Error(
        "Insert select error: selected fields are not the same or are in a different order compared to the table definition"
      );
    }
    return new SQLiteInsertBase(this.table, select, this.session, this.dialect, this.withList, true);
  }
};
var SQLiteInsertBase = class extends QueryPromise {
  static {
    __name(this, "SQLiteInsertBase");
  }
  constructor(table3, values2, session, dialect, withList, select) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { table: table3, values: values2, withList, select };
  }
  static [entityKind] = "SQLiteInsert";
  /** @internal */
  config;
  returning(fields = this.config.table[SQLiteTable.Symbol.Columns]) {
    this.config.returning = orderSelectedFields(fields);
    return this;
  }
  /**
   * Adds an `on conflict do nothing` clause to the query.
   *
   * Calling this method simply avoids inserting a row as its alternative action.
   *
   * See docs: {@link https://orm.drizzle.team/docs/insert#on-conflict-do-nothing}
   *
   * @param config The `target` and `where` clauses.
   *
   * @example
   * ```ts
   * // Insert one row and cancel the insert if there's a conflict
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoNothing();
   *
   * // Explicitly specify conflict target
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoNothing({ target: cars.id });
   * ```
   */
  onConflictDoNothing(config2 = {}) {
    if (!this.config.onConflict) this.config.onConflict = [];
    if (config2.target === void 0) {
      this.config.onConflict.push(sql` on conflict do nothing`);
    } else {
      const targetSql = Array.isArray(config2.target) ? sql`${config2.target}` : sql`${[config2.target]}`;
      const whereSql = config2.where ? sql` where ${config2.where}` : sql``;
      this.config.onConflict.push(sql` on conflict ${targetSql} do nothing${whereSql}`);
    }
    return this;
  }
  /**
   * Adds an `on conflict do update` clause to the query.
   *
   * Calling this method will update the existing row that conflicts with the row proposed for insertion as its alternative action.
   *
   * See docs: {@link https://orm.drizzle.team/docs/insert#upserts-and-conflicts}
   *
   * @param config The `target`, `set` and `where` clauses.
   *
   * @example
   * ```ts
   * // Update the row if there's a conflict
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoUpdate({
   *     target: cars.id,
   *     set: { brand: 'Porsche' }
   *   });
   *
   * // Upsert with 'where' clause
   * await db.insert(cars)
   *   .values({ id: 1, brand: 'BMW' })
   *   .onConflictDoUpdate({
   *     target: cars.id,
   *     set: { brand: 'newBMW' },
   *     where: sql`${cars.createdAt} > '2023-01-01'::date`,
   *   });
   * ```
   */
  onConflictDoUpdate(config2) {
    if (config2.where && (config2.targetWhere || config2.setWhere)) {
      throw new Error(
        'You cannot use both "where" and "targetWhere"/"setWhere" at the same time - "where" is deprecated, use "targetWhere" or "setWhere" instead.'
      );
    }
    if (!this.config.onConflict) this.config.onConflict = [];
    const whereSql = config2.where ? sql` where ${config2.where}` : void 0;
    const targetWhereSql = config2.targetWhere ? sql` where ${config2.targetWhere}` : void 0;
    const setWhereSql = config2.setWhere ? sql` where ${config2.setWhere}` : void 0;
    const targetSql = Array.isArray(config2.target) ? sql`${config2.target}` : sql`${[config2.target]}`;
    const setSql = this.dialect.buildUpdateSet(this.config.table, mapUpdateSet(this.config.table, config2.set));
    this.config.onConflict.push(
      sql` on conflict ${targetSql}${targetWhereSql} do update set ${setSql}${whereSql}${setWhereSql}`
    );
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildInsertQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(isOneTimeQuery = true) {
    return this.session[isOneTimeQuery ? "prepareOneTimeQuery" : "prepareQuery"](
      this.dialect.sqlToQuery(this.getSQL()),
      this.config.returning,
      this.config.returning ? "all" : "run",
      true,
      void 0,
      {
        type: "insert",
        tables: extractUsedTable(this.config.table)
      }
    );
  }
  prepare() {
    return this._prepare(false);
  }
  run = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().run(placeholderValues);
  }, "run");
  all = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().all(placeholderValues);
  }, "all");
  get = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().get(placeholderValues);
  }, "get");
  values = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().values(placeholderValues);
  }, "values");
  async execute() {
    return this.config.returning ? this.all() : this.run();
  }
  $dynamic() {
    return this;
  }
};

// ../node_modules/drizzle-orm/sqlite-core/query-builders/update.js
var SQLiteUpdateBuilder = class {
  static {
    __name(this, "SQLiteUpdateBuilder");
  }
  constructor(table3, session, dialect, withList) {
    this.table = table3;
    this.session = session;
    this.dialect = dialect;
    this.withList = withList;
  }
  static [entityKind] = "SQLiteUpdateBuilder";
  set(values2) {
    return new SQLiteUpdateBase(
      this.table,
      mapUpdateSet(this.table, values2),
      this.session,
      this.dialect,
      this.withList
    );
  }
};
var SQLiteUpdateBase = class extends QueryPromise {
  static {
    __name(this, "SQLiteUpdateBase");
  }
  constructor(table3, set, session, dialect, withList) {
    super();
    this.session = session;
    this.dialect = dialect;
    this.config = { set, table: table3, withList, joins: [] };
  }
  static [entityKind] = "SQLiteUpdate";
  /** @internal */
  config;
  from(source) {
    this.config.from = source;
    return this;
  }
  createJoin(joinType) {
    return (table3, on2) => {
      const tableName = getTableLikeName(table3);
      if (typeof tableName === "string" && this.config.joins.some((join) => join.alias === tableName)) {
        throw new Error(`Alias "${tableName}" is already used in this query`);
      }
      if (typeof on2 === "function") {
        const from = this.config.from ? is(table3, SQLiteTable) ? table3[Table.Symbol.Columns] : is(table3, Subquery) ? table3._.selectedFields : is(table3, SQLiteViewBase) ? table3[ViewBaseConfig].selectedFields : void 0 : void 0;
        on2 = on2(
          new Proxy(
            this.config.table[Table.Symbol.Columns],
            new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
          ),
          from && new Proxy(
            from,
            new SelectionProxyHandler({ sqlAliasedBehavior: "sql", sqlBehavior: "sql" })
          )
        );
      }
      this.config.joins.push({ on: on2, table: table3, joinType, alias: tableName });
      return this;
    };
  }
  leftJoin = this.createJoin("left");
  rightJoin = this.createJoin("right");
  innerJoin = this.createJoin("inner");
  fullJoin = this.createJoin("full");
  /**
   * Adds a 'where' clause to the query.
   *
   * Calling this method will update only those rows that fulfill a specified condition.
   *
   * See docs: {@link https://orm.drizzle.team/docs/update}
   *
   * @param where the 'where' clause.
   *
   * @example
   * You can use conditional operators and `sql function` to filter the rows to be updated.
   *
   * ```ts
   * // Update all cars with green color
   * db.update(cars).set({ color: 'red' })
   *   .where(eq(cars.color, 'green'));
   * // or
   * db.update(cars).set({ color: 'red' })
   *   .where(sql`${cars.color} = 'green'`)
   * ```
   *
   * You can logically combine conditional operators with `and()` and `or()` operators:
   *
   * ```ts
   * // Update all BMW cars with a green color
   * db.update(cars).set({ color: 'red' })
   *   .where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
   *
   * // Update all cars with the green or blue color
   * db.update(cars).set({ color: 'red' })
   *   .where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
   * ```
   */
  where(where) {
    this.config.where = where;
    return this;
  }
  orderBy(...columns2) {
    if (typeof columns2[0] === "function") {
      const orderBy = columns2[0](
        new Proxy(
          this.config.table[Table.Symbol.Columns],
          new SelectionProxyHandler({ sqlAliasedBehavior: "alias", sqlBehavior: "sql" })
        )
      );
      const orderByArray = Array.isArray(orderBy) ? orderBy : [orderBy];
      this.config.orderBy = orderByArray;
    } else {
      const orderByArray = columns2;
      this.config.orderBy = orderByArray;
    }
    return this;
  }
  limit(limit) {
    this.config.limit = limit;
    return this;
  }
  returning(fields = this.config.table[SQLiteTable.Symbol.Columns]) {
    this.config.returning = orderSelectedFields(fields);
    return this;
  }
  /** @internal */
  getSQL() {
    return this.dialect.buildUpdateQuery(this.config);
  }
  toSQL() {
    const { typings: _typings, ...rest } = this.dialect.sqlToQuery(this.getSQL());
    return rest;
  }
  /** @internal */
  _prepare(isOneTimeQuery = true) {
    return this.session[isOneTimeQuery ? "prepareOneTimeQuery" : "prepareQuery"](
      this.dialect.sqlToQuery(this.getSQL()),
      this.config.returning,
      this.config.returning ? "all" : "run",
      true,
      void 0,
      {
        type: "insert",
        tables: extractUsedTable(this.config.table)
      }
    );
  }
  prepare() {
    return this._prepare(false);
  }
  run = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().run(placeholderValues);
  }, "run");
  all = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().all(placeholderValues);
  }, "all");
  get = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().get(placeholderValues);
  }, "get");
  values = /* @__PURE__ */ __name((placeholderValues) => {
    return this._prepare().values(placeholderValues);
  }, "values");
  async execute() {
    return this.config.returning ? this.all() : this.run();
  }
  $dynamic() {
    return this;
  }
};

// ../node_modules/drizzle-orm/sqlite-core/query-builders/count.js
var SQLiteCountBuilder = class _SQLiteCountBuilder extends SQL {
  static {
    __name(this, "SQLiteCountBuilder");
  }
  constructor(params) {
    super(_SQLiteCountBuilder.buildEmbeddedCount(params.source, params.filters).queryChunks);
    this.params = params;
    this.session = params.session;
    this.sql = _SQLiteCountBuilder.buildCount(
      params.source,
      params.filters
    );
  }
  sql;
  static [entityKind] = "SQLiteCountBuilderAsync";
  [Symbol.toStringTag] = "SQLiteCountBuilderAsync";
  session;
  static buildEmbeddedCount(source, filters) {
    return sql`(select count(*) from ${source}${sql.raw(" where ").if(filters)}${filters})`;
  }
  static buildCount(source, filters) {
    return sql`select count(*) from ${source}${sql.raw(" where ").if(filters)}${filters}`;
  }
  then(onfulfilled, onrejected) {
    return Promise.resolve(this.session.count(this.sql)).then(
      onfulfilled,
      onrejected
    );
  }
  catch(onRejected) {
    return this.then(void 0, onRejected);
  }
  finally(onFinally) {
    return this.then(
      (value) => {
        onFinally?.();
        return value;
      },
      (reason) => {
        onFinally?.();
        throw reason;
      }
    );
  }
};

// ../node_modules/drizzle-orm/sqlite-core/query-builders/query.js
var RelationalQueryBuilder = class {
  static {
    __name(this, "RelationalQueryBuilder");
  }
  constructor(mode, fullSchema, schema, tableNamesMap, table3, tableConfig, dialect, session) {
    this.mode = mode;
    this.fullSchema = fullSchema;
    this.schema = schema;
    this.tableNamesMap = tableNamesMap;
    this.table = table3;
    this.tableConfig = tableConfig;
    this.dialect = dialect;
    this.session = session;
  }
  static [entityKind] = "SQLiteAsyncRelationalQueryBuilder";
  findMany(config2) {
    return this.mode === "sync" ? new SQLiteSyncRelationalQuery(
      this.fullSchema,
      this.schema,
      this.tableNamesMap,
      this.table,
      this.tableConfig,
      this.dialect,
      this.session,
      config2 ? config2 : {},
      "many"
    ) : new SQLiteRelationalQuery(
      this.fullSchema,
      this.schema,
      this.tableNamesMap,
      this.table,
      this.tableConfig,
      this.dialect,
      this.session,
      config2 ? config2 : {},
      "many"
    );
  }
  findFirst(config2) {
    return this.mode === "sync" ? new SQLiteSyncRelationalQuery(
      this.fullSchema,
      this.schema,
      this.tableNamesMap,
      this.table,
      this.tableConfig,
      this.dialect,
      this.session,
      config2 ? { ...config2, limit: 1 } : { limit: 1 },
      "first"
    ) : new SQLiteRelationalQuery(
      this.fullSchema,
      this.schema,
      this.tableNamesMap,
      this.table,
      this.tableConfig,
      this.dialect,
      this.session,
      config2 ? { ...config2, limit: 1 } : { limit: 1 },
      "first"
    );
  }
};
var SQLiteRelationalQuery = class extends QueryPromise {
  static {
    __name(this, "SQLiteRelationalQuery");
  }
  constructor(fullSchema, schema, tableNamesMap, table3, tableConfig, dialect, session, config2, mode) {
    super();
    this.fullSchema = fullSchema;
    this.schema = schema;
    this.tableNamesMap = tableNamesMap;
    this.table = table3;
    this.tableConfig = tableConfig;
    this.dialect = dialect;
    this.session = session;
    this.config = config2;
    this.mode = mode;
  }
  static [entityKind] = "SQLiteAsyncRelationalQuery";
  /** @internal */
  mode;
  /** @internal */
  getSQL() {
    return this.dialect.buildRelationalQuery({
      fullSchema: this.fullSchema,
      schema: this.schema,
      tableNamesMap: this.tableNamesMap,
      table: this.table,
      tableConfig: this.tableConfig,
      queryConfig: this.config,
      tableAlias: this.tableConfig.tsName
    }).sql;
  }
  /** @internal */
  _prepare(isOneTimeQuery = false) {
    const { query, builtQuery } = this._toSQL();
    return this.session[isOneTimeQuery ? "prepareOneTimeQuery" : "prepareQuery"](
      builtQuery,
      void 0,
      this.mode === "first" ? "get" : "all",
      true,
      (rawRows, mapColumnValue) => {
        const rows = rawRows.map(
          (row) => mapRelationalRow(this.schema, this.tableConfig, row, query.selection, mapColumnValue)
        );
        if (this.mode === "first") {
          return rows[0];
        }
        return rows;
      }
    );
  }
  prepare() {
    return this._prepare(false);
  }
  _toSQL() {
    const query = this.dialect.buildRelationalQuery({
      fullSchema: this.fullSchema,
      schema: this.schema,
      tableNamesMap: this.tableNamesMap,
      table: this.table,
      tableConfig: this.tableConfig,
      queryConfig: this.config,
      tableAlias: this.tableConfig.tsName
    });
    const builtQuery = this.dialect.sqlToQuery(query.sql);
    return { query, builtQuery };
  }
  toSQL() {
    return this._toSQL().builtQuery;
  }
  /** @internal */
  executeRaw() {
    if (this.mode === "first") {
      return this._prepare(false).get();
    }
    return this._prepare(false).all();
  }
  async execute() {
    return this.executeRaw();
  }
};
var SQLiteSyncRelationalQuery = class extends SQLiteRelationalQuery {
  static {
    __name(this, "SQLiteSyncRelationalQuery");
  }
  static [entityKind] = "SQLiteSyncRelationalQuery";
  sync() {
    return this.executeRaw();
  }
};

// ../node_modules/drizzle-orm/sqlite-core/query-builders/raw.js
var SQLiteRaw = class extends QueryPromise {
  static {
    __name(this, "SQLiteRaw");
  }
  constructor(execute, getSQL, action, dialect, mapBatchResult) {
    super();
    this.execute = execute;
    this.getSQL = getSQL;
    this.dialect = dialect;
    this.mapBatchResult = mapBatchResult;
    this.config = { action };
  }
  static [entityKind] = "SQLiteRaw";
  /** @internal */
  config;
  getQuery() {
    return { ...this.dialect.sqlToQuery(this.getSQL()), method: this.config.action };
  }
  mapResult(result, isFromBatch) {
    return isFromBatch ? this.mapBatchResult(result) : result;
  }
  _prepare() {
    return this;
  }
  /** @internal */
  isResponseInArrayMode() {
    return false;
  }
};

// ../node_modules/drizzle-orm/sqlite-core/db.js
var BaseSQLiteDatabase = class {
  static {
    __name(this, "BaseSQLiteDatabase");
  }
  constructor(resultKind, dialect, session, schema) {
    this.resultKind = resultKind;
    this.dialect = dialect;
    this.session = session;
    this._ = schema ? {
      schema: schema.schema,
      fullSchema: schema.fullSchema,
      tableNamesMap: schema.tableNamesMap
    } : {
      schema: void 0,
      fullSchema: {},
      tableNamesMap: {}
    };
    this.query = {};
    const query = this.query;
    if (this._.schema) {
      for (const [tableName, columns2] of Object.entries(this._.schema)) {
        query[tableName] = new RelationalQueryBuilder(
          resultKind,
          schema.fullSchema,
          this._.schema,
          this._.tableNamesMap,
          schema.fullSchema[tableName],
          columns2,
          dialect,
          session
        );
      }
    }
    this.$cache = { invalidate: /* @__PURE__ */ __name(async (_params) => {
    }, "invalidate") };
  }
  static [entityKind] = "BaseSQLiteDatabase";
  query;
  /**
   * Creates a subquery that defines a temporary named result set as a CTE.
   *
   * It is useful for breaking down complex queries into simpler parts and for reusing the result set in subsequent parts of the query.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#with-clause}
   *
   * @param alias The alias for the subquery.
   *
   * Failure to provide an alias will result in a DrizzleTypeError, preventing the subquery from being referenced in other queries.
   *
   * @example
   *
   * ```ts
   * // Create a subquery with alias 'sq' and use it in the select query
   * const sq = db.$with('sq').as(db.select().from(users).where(eq(users.id, 42)));
   *
   * const result = await db.with(sq).select().from(sq);
   * ```
   *
   * To select arbitrary SQL values as fields in a CTE and reference them in other CTEs or in the main query, you need to add aliases to them:
   *
   * ```ts
   * // Select an arbitrary SQL value as a field in a CTE and reference it in the main query
   * const sq = db.$with('sq').as(db.select({
   *   name: sql<string>`upper(${users.name})`.as('name'),
   * })
   * .from(users));
   *
   * const result = await db.with(sq).select({ name: sq.name }).from(sq);
   * ```
   */
  $with = /* @__PURE__ */ __name((alias, selection) => {
    const self = this;
    const as = /* @__PURE__ */ __name((qb) => {
      if (typeof qb === "function") {
        qb = qb(new QueryBuilder(self.dialect));
      }
      return new Proxy(
        new WithSubquery(
          qb.getSQL(),
          selection ?? ("getSelectedFields" in qb ? qb.getSelectedFields() ?? {} : {}),
          alias,
          true
        ),
        new SelectionProxyHandler({ alias, sqlAliasedBehavior: "alias", sqlBehavior: "error" })
      );
    }, "as");
    return { as };
  }, "$with");
  $count(source, filters) {
    return new SQLiteCountBuilder({ source, filters, session: this.session });
  }
  /**
   * Incorporates a previously defined CTE (using `$with`) into the main query.
   *
   * This method allows the main query to reference a temporary named result set.
   *
   * See docs: {@link https://orm.drizzle.team/docs/select#with-clause}
   *
   * @param queries The CTEs to incorporate into the main query.
   *
   * @example
   *
   * ```ts
   * // Define a subquery 'sq' as a CTE using $with
   * const sq = db.$with('sq').as(db.select().from(users).where(eq(users.id, 42)));
   *
   * // Incorporate the CTE 'sq' into the main query and select from it
   * const result = await db.with(sq).select().from(sq);
   * ```
   */
  with(...queries) {
    const self = this;
    function select(fields) {
      return new SQLiteSelectBuilder({
        fields: fields ?? void 0,
        session: self.session,
        dialect: self.dialect,
        withList: queries
      });
    }
    __name(select, "select");
    function selectDistinct(fields) {
      return new SQLiteSelectBuilder({
        fields: fields ?? void 0,
        session: self.session,
        dialect: self.dialect,
        withList: queries,
        distinct: true
      });
    }
    __name(selectDistinct, "selectDistinct");
    function update(table3) {
      return new SQLiteUpdateBuilder(table3, self.session, self.dialect, queries);
    }
    __name(update, "update");
    function insert(into) {
      return new SQLiteInsertBuilder(into, self.session, self.dialect, queries);
    }
    __name(insert, "insert");
    function delete_(from) {
      return new SQLiteDeleteBase(from, self.session, self.dialect, queries);
    }
    __name(delete_, "delete_");
    return { select, selectDistinct, update, insert, delete: delete_ };
  }
  select(fields) {
    return new SQLiteSelectBuilder({ fields: fields ?? void 0, session: this.session, dialect: this.dialect });
  }
  selectDistinct(fields) {
    return new SQLiteSelectBuilder({
      fields: fields ?? void 0,
      session: this.session,
      dialect: this.dialect,
      distinct: true
    });
  }
  /**
   * Creates an update query.
   *
   * Calling this method without `.where()` clause will update all rows in a table. The `.where()` clause specifies which rows should be updated.
   *
   * Use `.set()` method to specify which values to update.
   *
   * See docs: {@link https://orm.drizzle.team/docs/update}
   *
   * @param table The table to update.
   *
   * @example
   *
   * ```ts
   * // Update all rows in the 'cars' table
   * await db.update(cars).set({ color: 'red' });
   *
   * // Update rows with filters and conditions
   * await db.update(cars).set({ color: 'red' }).where(eq(cars.brand, 'BMW'));
   *
   * // Update with returning clause
   * const updatedCar: Car[] = await db.update(cars)
   *   .set({ color: 'red' })
   *   .where(eq(cars.id, 1))
   *   .returning();
   * ```
   */
  update(table3) {
    return new SQLiteUpdateBuilder(table3, this.session, this.dialect);
  }
  $cache;
  /**
   * Creates an insert query.
   *
   * Calling this method will create new rows in a table. Use `.values()` method to specify which values to insert.
   *
   * See docs: {@link https://orm.drizzle.team/docs/insert}
   *
   * @param table The table to insert into.
   *
   * @example
   *
   * ```ts
   * // Insert one row
   * await db.insert(cars).values({ brand: 'BMW' });
   *
   * // Insert multiple rows
   * await db.insert(cars).values([{ brand: 'BMW' }, { brand: 'Porsche' }]);
   *
   * // Insert with returning clause
   * const insertedCar: Car[] = await db.insert(cars)
   *   .values({ brand: 'BMW' })
   *   .returning();
   * ```
   */
  insert(into) {
    return new SQLiteInsertBuilder(into, this.session, this.dialect);
  }
  /**
   * Creates a delete query.
   *
   * Calling this method without `.where()` clause will delete all rows in a table. The `.where()` clause specifies which rows should be deleted.
   *
   * See docs: {@link https://orm.drizzle.team/docs/delete}
   *
   * @param table The table to delete from.
   *
   * @example
   *
   * ```ts
   * // Delete all rows in the 'cars' table
   * await db.delete(cars);
   *
   * // Delete rows with filters and conditions
   * await db.delete(cars).where(eq(cars.color, 'green'));
   *
   * // Delete with returning clause
   * const deletedCar: Car[] = await db.delete(cars)
   *   .where(eq(cars.id, 1))
   *   .returning();
   * ```
   */
  delete(from) {
    return new SQLiteDeleteBase(from, this.session, this.dialect);
  }
  run(query) {
    const sequel = typeof query === "string" ? sql.raw(query) : query.getSQL();
    if (this.resultKind === "async") {
      return new SQLiteRaw(
        async () => this.session.run(sequel),
        () => sequel,
        "run",
        this.dialect,
        this.session.extractRawRunValueFromBatchResult.bind(this.session)
      );
    }
    return this.session.run(sequel);
  }
  all(query) {
    const sequel = typeof query === "string" ? sql.raw(query) : query.getSQL();
    if (this.resultKind === "async") {
      return new SQLiteRaw(
        async () => this.session.all(sequel),
        () => sequel,
        "all",
        this.dialect,
        this.session.extractRawAllValueFromBatchResult.bind(this.session)
      );
    }
    return this.session.all(sequel);
  }
  get(query) {
    const sequel = typeof query === "string" ? sql.raw(query) : query.getSQL();
    if (this.resultKind === "async") {
      return new SQLiteRaw(
        async () => this.session.get(sequel),
        () => sequel,
        "get",
        this.dialect,
        this.session.extractRawGetValueFromBatchResult.bind(this.session)
      );
    }
    return this.session.get(sequel);
  }
  values(query) {
    const sequel = typeof query === "string" ? sql.raw(query) : query.getSQL();
    if (this.resultKind === "async") {
      return new SQLiteRaw(
        async () => this.session.values(sequel),
        () => sequel,
        "values",
        this.dialect,
        this.session.extractRawValuesValueFromBatchResult.bind(this.session)
      );
    }
    return this.session.values(sequel);
  }
  transaction(transaction, config2) {
    return this.session.transaction(transaction, config2);
  }
};

// ../node_modules/drizzle-orm/cache/core/cache.js
var Cache = class {
  static {
    __name(this, "Cache");
  }
  static [entityKind] = "Cache";
};
var NoopCache = class extends Cache {
  static {
    __name(this, "NoopCache");
  }
  strategy() {
    return "all";
  }
  static [entityKind] = "NoopCache";
  async get(_key) {
    return void 0;
  }
  async put(_hashedQuery, _response, _tables, _config) {
  }
  async onMutate(_params) {
  }
};
async function hashQuery(sql2, params) {
  const dataToHash = `${sql2}-${JSON.stringify(params)}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(dataToHash);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = [...new Uint8Array(hashBuffer)];
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return hashHex;
}
__name(hashQuery, "hashQuery");

// ../node_modules/drizzle-orm/sqlite-core/session.js
var ExecuteResultSync = class extends QueryPromise {
  static {
    __name(this, "ExecuteResultSync");
  }
  constructor(resultCb) {
    super();
    this.resultCb = resultCb;
  }
  static [entityKind] = "ExecuteResultSync";
  async execute() {
    return this.resultCb();
  }
  sync() {
    return this.resultCb();
  }
};
var SQLitePreparedQuery = class {
  static {
    __name(this, "SQLitePreparedQuery");
  }
  constructor(mode, executeMethod, query, cache, queryMetadata, cacheConfig) {
    this.mode = mode;
    this.executeMethod = executeMethod;
    this.query = query;
    this.cache = cache;
    this.queryMetadata = queryMetadata;
    this.cacheConfig = cacheConfig;
    if (cache && cache.strategy() === "all" && cacheConfig === void 0) {
      this.cacheConfig = { enable: true, autoInvalidate: true };
    }
    if (!this.cacheConfig?.enable) {
      this.cacheConfig = void 0;
    }
  }
  static [entityKind] = "PreparedQuery";
  /** @internal */
  joinsNotNullableMap;
  /** @internal */
  async queryWithCache(queryString, params, query) {
    if (this.cache === void 0 || is(this.cache, NoopCache) || this.queryMetadata === void 0) {
      try {
        return await query();
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if (this.cacheConfig && !this.cacheConfig.enable) {
      try {
        return await query();
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if ((this.queryMetadata.type === "insert" || this.queryMetadata.type === "update" || this.queryMetadata.type === "delete") && this.queryMetadata.tables.length > 0) {
      try {
        const [res] = await Promise.all([
          query(),
          this.cache.onMutate({ tables: this.queryMetadata.tables })
        ]);
        return res;
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if (!this.cacheConfig) {
      try {
        return await query();
      } catch (e) {
        throw new DrizzleQueryError(queryString, params, e);
      }
    }
    if (this.queryMetadata.type === "select") {
      const fromCache = await this.cache.get(
        this.cacheConfig.tag ?? await hashQuery(queryString, params),
        this.queryMetadata.tables,
        this.cacheConfig.tag !== void 0,
        this.cacheConfig.autoInvalidate
      );
      if (fromCache === void 0) {
        let result;
        try {
          result = await query();
        } catch (e) {
          throw new DrizzleQueryError(queryString, params, e);
        }
        await this.cache.put(
          this.cacheConfig.tag ?? await hashQuery(queryString, params),
          result,
          // make sure we send tables that were used in a query only if user wants to invalidate it on each write
          this.cacheConfig.autoInvalidate ? this.queryMetadata.tables : [],
          this.cacheConfig.tag !== void 0,
          this.cacheConfig.config
        );
        return result;
      }
      return fromCache;
    }
    try {
      return await query();
    } catch (e) {
      throw new DrizzleQueryError(queryString, params, e);
    }
  }
  getQuery() {
    return this.query;
  }
  mapRunResult(result, _isFromBatch) {
    return result;
  }
  mapAllResult(_result, _isFromBatch) {
    throw new Error("Not implemented");
  }
  mapGetResult(_result, _isFromBatch) {
    throw new Error("Not implemented");
  }
  execute(placeholderValues) {
    if (this.mode === "async") {
      return this[this.executeMethod](placeholderValues);
    }
    return new ExecuteResultSync(() => this[this.executeMethod](placeholderValues));
  }
  mapResult(response, isFromBatch) {
    switch (this.executeMethod) {
      case "run": {
        return this.mapRunResult(response, isFromBatch);
      }
      case "all": {
        return this.mapAllResult(response, isFromBatch);
      }
      case "get": {
        return this.mapGetResult(response, isFromBatch);
      }
    }
  }
};
var SQLiteSession = class {
  static {
    __name(this, "SQLiteSession");
  }
  constructor(dialect) {
    this.dialect = dialect;
  }
  static [entityKind] = "SQLiteSession";
  prepareOneTimeQuery(query, fields, executeMethod, isResponseInArrayMode, customResultMapper, queryMetadata, cacheConfig) {
    return this.prepareQuery(
      query,
      fields,
      executeMethod,
      isResponseInArrayMode,
      customResultMapper,
      queryMetadata,
      cacheConfig
    );
  }
  run(query) {
    const staticQuery = this.dialect.sqlToQuery(query);
    try {
      return this.prepareOneTimeQuery(staticQuery, void 0, "run", false).run();
    } catch (err) {
      throw new DrizzleError({ cause: err, message: `Failed to run the query '${staticQuery.sql}'` });
    }
  }
  /** @internal */
  extractRawRunValueFromBatchResult(result) {
    return result;
  }
  all(query) {
    return this.prepareOneTimeQuery(this.dialect.sqlToQuery(query), void 0, "run", false).all();
  }
  /** @internal */
  extractRawAllValueFromBatchResult(_result) {
    throw new Error("Not implemented");
  }
  get(query) {
    return this.prepareOneTimeQuery(this.dialect.sqlToQuery(query), void 0, "run", false).get();
  }
  /** @internal */
  extractRawGetValueFromBatchResult(_result) {
    throw new Error("Not implemented");
  }
  values(query) {
    return this.prepareOneTimeQuery(this.dialect.sqlToQuery(query), void 0, "run", false).values();
  }
  async count(sql2) {
    const result = await this.values(sql2);
    return result[0][0];
  }
  /** @internal */
  extractRawValuesValueFromBatchResult(_result) {
    throw new Error("Not implemented");
  }
};
var SQLiteTransaction = class extends BaseSQLiteDatabase {
  static {
    __name(this, "SQLiteTransaction");
  }
  constructor(resultType, dialect, session, schema, nestedIndex = 0) {
    super(resultType, dialect, session, schema);
    this.schema = schema;
    this.nestedIndex = nestedIndex;
  }
  static [entityKind] = "SQLiteTransaction";
  rollback() {
    throw new TransactionRollbackError();
  }
};

// ../node_modules/drizzle-orm/d1/session.js
var SQLiteD1Session = class extends SQLiteSession {
  static {
    __name(this, "SQLiteD1Session");
  }
  constructor(client, dialect, schema, options = {}) {
    super(dialect);
    this.client = client;
    this.schema = schema;
    this.options = options;
    this.logger = options.logger ?? new NoopLogger();
    this.cache = options.cache ?? new NoopCache();
  }
  static [entityKind] = "SQLiteD1Session";
  logger;
  cache;
  prepareQuery(query, fields, executeMethod, isResponseInArrayMode, customResultMapper, queryMetadata, cacheConfig) {
    const stmt = this.client.prepare(query.sql);
    return new D1PreparedQuery(
      stmt,
      query,
      this.logger,
      this.cache,
      queryMetadata,
      cacheConfig,
      fields,
      executeMethod,
      isResponseInArrayMode,
      customResultMapper
    );
  }
  async batch(queries) {
    const preparedQueries = [];
    const builtQueries = [];
    for (const query of queries) {
      const preparedQuery = query._prepare();
      const builtQuery = preparedQuery.getQuery();
      preparedQueries.push(preparedQuery);
      if (builtQuery.params.length > 0) {
        builtQueries.push(preparedQuery.stmt.bind(...builtQuery.params));
      } else {
        const builtQuery2 = preparedQuery.getQuery();
        builtQueries.push(
          this.client.prepare(builtQuery2.sql).bind(...builtQuery2.params)
        );
      }
    }
    const batchResults = await this.client.batch(builtQueries);
    return batchResults.map((result, i) => preparedQueries[i].mapResult(result, true));
  }
  extractRawAllValueFromBatchResult(result) {
    return result.results;
  }
  extractRawGetValueFromBatchResult(result) {
    return result.results[0];
  }
  extractRawValuesValueFromBatchResult(result) {
    return d1ToRawMapping(result.results);
  }
  async transaction(transaction, config2) {
    const tx = new D1Transaction("async", this.dialect, this, this.schema);
    await this.run(sql.raw(`begin${config2?.behavior ? " " + config2.behavior : ""}`));
    try {
      const result = await transaction(tx);
      await this.run(sql`commit`);
      return result;
    } catch (err) {
      await this.run(sql`rollback`);
      throw err;
    }
  }
};
var D1Transaction = class _D1Transaction extends SQLiteTransaction {
  static {
    __name(this, "D1Transaction");
  }
  static [entityKind] = "D1Transaction";
  async transaction(transaction) {
    const savepointName = `sp${this.nestedIndex}`;
    const tx = new _D1Transaction("async", this.dialect, this.session, this.schema, this.nestedIndex + 1);
    await this.session.run(sql.raw(`savepoint ${savepointName}`));
    try {
      const result = await transaction(tx);
      await this.session.run(sql.raw(`release savepoint ${savepointName}`));
      return result;
    } catch (err) {
      await this.session.run(sql.raw(`rollback to savepoint ${savepointName}`));
      throw err;
    }
  }
};
function d1ToRawMapping(results) {
  const rows = [];
  for (const row of results) {
    const entry = Object.keys(row).map((k) => row[k]);
    rows.push(entry);
  }
  return rows;
}
__name(d1ToRawMapping, "d1ToRawMapping");
var D1PreparedQuery = class extends SQLitePreparedQuery {
  static {
    __name(this, "D1PreparedQuery");
  }
  constructor(stmt, query, logger2, cache, queryMetadata, cacheConfig, fields, executeMethod, _isResponseInArrayMode, customResultMapper) {
    super("async", executeMethod, query, cache, queryMetadata, cacheConfig);
    this.logger = logger2;
    this._isResponseInArrayMode = _isResponseInArrayMode;
    this.customResultMapper = customResultMapper;
    this.fields = fields;
    this.stmt = stmt;
  }
  static [entityKind] = "D1PreparedQuery";
  /** @internal */
  customResultMapper;
  /** @internal */
  fields;
  /** @internal */
  stmt;
  async run(placeholderValues) {
    const params = fillPlaceholders(this.query.params, placeholderValues ?? {});
    this.logger.logQuery(this.query.sql, params);
    return await this.queryWithCache(this.query.sql, params, async () => {
      return this.stmt.bind(...params).run();
    });
  }
  async all(placeholderValues) {
    const { fields, query, logger: logger2, stmt, customResultMapper } = this;
    if (!fields && !customResultMapper) {
      const params = fillPlaceholders(query.params, placeholderValues ?? {});
      logger2.logQuery(query.sql, params);
      return await this.queryWithCache(query.sql, params, async () => {
        return stmt.bind(...params).all().then(({ results }) => this.mapAllResult(results));
      });
    }
    const rows = await this.values(placeholderValues);
    return this.mapAllResult(rows);
  }
  mapAllResult(rows, isFromBatch) {
    if (isFromBatch) {
      rows = d1ToRawMapping(rows.results);
    }
    if (!this.fields && !this.customResultMapper) {
      return rows;
    }
    if (this.customResultMapper) {
      return this.customResultMapper(rows);
    }
    return rows.map((row) => mapResultRow(this.fields, row, this.joinsNotNullableMap));
  }
  async get(placeholderValues) {
    const { fields, joinsNotNullableMap, query, logger: logger2, stmt, customResultMapper } = this;
    if (!fields && !customResultMapper) {
      const params = fillPlaceholders(query.params, placeholderValues ?? {});
      logger2.logQuery(query.sql, params);
      return await this.queryWithCache(query.sql, params, async () => {
        return stmt.bind(...params).all().then(({ results }) => results[0]);
      });
    }
    const rows = await this.values(placeholderValues);
    if (!rows[0]) {
      return void 0;
    }
    if (customResultMapper) {
      return customResultMapper(rows);
    }
    return mapResultRow(fields, rows[0], joinsNotNullableMap);
  }
  mapGetResult(result, isFromBatch) {
    if (isFromBatch) {
      result = d1ToRawMapping(result.results)[0];
    }
    if (!this.fields && !this.customResultMapper) {
      return result;
    }
    if (this.customResultMapper) {
      return this.customResultMapper([result]);
    }
    return mapResultRow(this.fields, result, this.joinsNotNullableMap);
  }
  async values(placeholderValues) {
    const params = fillPlaceholders(this.query.params, placeholderValues ?? {});
    this.logger.logQuery(this.query.sql, params);
    return await this.queryWithCache(this.query.sql, params, async () => {
      return this.stmt.bind(...params).raw();
    });
  }
  /** @internal */
  isResponseInArrayMode() {
    return this._isResponseInArrayMode;
  }
};

// ../node_modules/drizzle-orm/d1/driver.js
var DrizzleD1Database = class extends BaseSQLiteDatabase {
  static {
    __name(this, "DrizzleD1Database");
  }
  static [entityKind] = "D1Database";
  async batch(batch) {
    return this.session.batch(batch);
  }
};
function drizzle(client, config2 = {}) {
  const dialect = new SQLiteAsyncDialect({ casing: config2.casing });
  let logger2;
  if (config2.logger === true) {
    logger2 = new DefaultLogger();
  } else if (config2.logger !== false) {
    logger2 = config2.logger;
  }
  let schema;
  if (config2.schema) {
    const tablesConfig = extractTablesRelationalConfig(
      config2.schema,
      createTableRelationsHelpers
    );
    schema = {
      fullSchema: config2.schema,
      schema: tablesConfig.tables,
      tableNamesMap: tablesConfig.tableNamesMap
    };
  }
  const session = new SQLiteD1Session(client, dialect, schema, { logger: logger2, cache: config2.cache });
  const db2 = new DrizzleD1Database("async", dialect, session, schema);
  db2.$client = client;
  db2.$cache = config2.cache;
  if (db2.$cache) {
    db2.$cache["invalidate"] = config2.cache?.onMutate;
  }
  return db2;
}
__name(drizzle, "drizzle");

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  auditLogs: () => auditLogs,
  blocks: () => blocks,
  commentLikes: () => commentLikes,
  comments: () => comments,
  conversationParticipants: () => conversationParticipants,
  conversations: () => conversations,
  emailOutbox: () => emailOutbox,
  followRequests: () => followRequests,
  follows: () => follows,
  highlightItems: () => highlightItems,
  jobs: () => jobs,
  media: () => media,
  messageAttachments: () => messageAttachments,
  messages: () => messages,
  notificationPreferences: () => notificationPreferences,
  notifications: () => notifications,
  passwordResets: () => passwordResets,
  postLikes: () => postLikes,
  postMedia: () => postMedia,
  posts: () => posts,
  reelComments: () => reelComments,
  reelLikes: () => reelLikes,
  reelViews: () => reelViews,
  reels: () => reels,
  reports: () => reports,
  savedPosts: () => savedPosts,
  savedReels: () => savedReels,
  sessions: () => sessions,
  stories: () => stories,
  storyHighlights: () => storyHighlights,
  storyViews: () => storyViews,
  userProfiles: () => userProfiles,
  userSettings: () => userSettings,
  users: () => users,
  verificationRequests: () => verificationRequests
});
var id = /* @__PURE__ */ __name(() => text("id").primaryKey(), "id");
var now = /* @__PURE__ */ __name((name) => integer(name), "now");
var users = sqliteTable(
  "users",
  {
    id: id(),
    username: text("username").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    fullName: text("full_name").notNull(),
    status: text("status", { enum: ["active", "deactivated", "pending_deletion"] }).notNull().default("active"),
    isPrivate: integer("is_private", { mode: "boolean" }).notNull().default(false),
    isVerified: integer("is_verified", { mode: "boolean" }).notNull().default(false),
    verificationColor: text("verification_color", { enum: ["blue", "gold", "green", "violet"] }).notNull().default("blue"),
    emailVerifiedAt: now("email_verified_at"),
    followersCount: integer("followers_count").notNull().default(0),
    followingCount: integer("following_count").notNull().default(0),
    postsCount: integer("posts_count").notNull().default(0),
    deletionRequestedAt: now("deletion_requested_at"),
    onboardingState: text("onboarding_state").notNull().default("legacy"),
    createdAt: now("created_at").notNull(),
    updatedAt: now("updated_at").notNull()
  },
  (t) => [
    uniqueIndex("users_username_uq").on(t.username),
    uniqueIndex("users_email_uq").on(t.email),
    index("users_status_idx").on(t.status)
  ]
);
var userProfiles = sqliteTable(
  "user_profiles",
  {
    userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    bio: text("bio").notNull().default(""),
    website: text("website").notNull().default(""),
    location: text("location").notNull().default(""),
    pronouns: text("pronouns").notNull().default(""),
    avatarMediaId: text("avatar_media_id"),
    coverMediaId: text("cover_media_id").references(() => media.id, { onDelete: "set null" }),
    updatedAt: now("updated_at").notNull()
  },
  (t) => [index("user_profiles_avatar_idx").on(t.avatarMediaId)]
);
var userSettings = sqliteTable("user_settings", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  theme: text("theme", { enum: ["light", "dark", "system"] }).notNull().default("system"),
  storyVisibility: text("story_visibility", { enum: ["everyone", "followers", "close_friends"] }).notNull().default("followers"),
  language: text("language").notNull().default("en"),
  updatedAt: now("updated_at").notNull()
});
var notificationPreferences = sqliteTable("notification_preferences", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  notifyLikes: integer("notify_likes", { mode: "boolean" }).notNull().default(true),
  notifyComments: integer("notify_comments", { mode: "boolean" }).notNull().default(true),
  notifyFollows: integer("notify_follows", { mode: "boolean" }).notNull().default(true),
  notifyMessages: integer("notify_messages", { mode: "boolean" }).notNull().default(true),
  notifyStoryReactions: integer("notify_story_reactions", { mode: "boolean" }).notNull().default(true),
  emailDigest: integer("email_digest", { mode: "boolean" }).notNull().default(false)
});
var sessions = sqliteTable(
  "sessions",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    userAgent: text("user_agent").notNull().default(""),
    ipHash: text("ip_hash").notNull().default(""),
    createdAt: now("created_at").notNull(),
    lastSeenAt: now("last_seen_at").notNull(),
    expiresAt: now("expires_at").notNull(),
    revokedAt: now("revoked_at")
  },
  (t) => [
    uniqueIndex("sessions_token_uq").on(t.tokenHash),
    index("sessions_user_idx").on(t.userId),
    index("sessions_expiry_idx").on(t.expiresAt)
  ]
);
var verificationRequests = sqliteTable(
  "verification_requests",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    links: text("links").notNull().default(""),
    status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
    reviewedBy: text("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewNote: text("review_note"),
    createdAt: now("created_at").notNull(),
    updatedAt: now("updated_at").notNull()
  },
  (t) => [
    uniqueIndex("verification_requests_user_uq").on(t.userId),
    index("verification_requests_status_idx").on(t.status, t.updatedAt)
  ]
);
var passwordResets = sqliteTable(
  "password_resets",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    createdAt: now("created_at").notNull(),
    expiresAt: now("expires_at").notNull(),
    usedAt: now("used_at")
  },
  (t) => [
    uniqueIndex("password_resets_token_uq").on(t.tokenHash),
    index("password_resets_user_idx").on(t.userId)
  ]
);
var media = sqliteTable(
  "media",
  {
    id: id(),
    ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["image", "video"] }).notNull(),
    purpose: text("purpose", { enum: ["post", "story", "reel", "avatar", "message"] }).notNull(),
    r2Key: text("r2_key").notNull(),
    thumbKey: text("thumb_key"),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull().default(0),
    width: integer("width"),
    height: integer("height"),
    durationMs: integer("duration_ms"),
    blurhash: text("blurhash"),
    status: text("status", { enum: ["pending", "ready", "failed"] }).notNull().default("pending"),
    visibility: text("visibility", { enum: ["public", "followers", "private"] }).notNull().default("public"),
    createdAt: now("created_at").notNull()
  },
  (t) => [
    uniqueIndex("media_r2key_uq").on(t.r2Key),
    index("media_owner_idx").on(t.ownerId, t.createdAt),
    index("media_status_idx").on(t.status)
  ]
);
var follows = sqliteTable(
  "follows",
  {
    followerId: text("follower_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    followingId: text("following_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: now("created_at").notNull()
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followingId] }),
    index("follows_following_idx").on(t.followingId, t.createdAt)
  ]
);
var followRequests = sqliteTable(
  "follow_requests",
  {
    id: id(),
    requesterId: text("requester_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    targetId: text("target_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["pending", "accepted", "rejected", "cancelled"] }).notNull().default("pending"),
    createdAt: now("created_at").notNull(),
    respondedAt: now("responded_at")
  },
  (t) => [
    uniqueIndex("follow_requests_uq").on(t.requesterId, t.targetId),
    index("follow_requests_target_idx").on(t.targetId, t.status)
  ]
);
var blocks = sqliteTable(
  "blocks",
  {
    blockerId: text("blocker_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    blockedId: text("blocked_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: now("created_at").notNull()
  },
  (t) => [
    primaryKey({ columns: [t.blockerId, t.blockedId] }),
    index("blocks_blocked_idx").on(t.blockedId)
  ]
);
var posts = sqliteTable(
  "posts",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    caption: text("caption").notNull().default(""),
    location: text("location"),
    textBg: text("text_bg"),
    textColor: text("text_color"),
    visibility: text("visibility", { enum: ["public", "followers", "private"] }).notNull().default("public"),
    musicId: text("music_id"),
    likeCount: integer("like_count").notNull().default(0),
    commentCount: integer("comment_count").notNull().default(0),
    isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false),
    createdAt: now("created_at").notNull(),
    updatedAt: now("updated_at").notNull(),
    deletedAt: now("deleted_at")
  },
  (t) => [
    index("posts_user_idx").on(t.userId, t.createdAt),
    index("posts_created_idx").on(t.createdAt),
    index("posts_live_idx").on(t.deletedAt, t.createdAt)
  ]
);
var postMedia = sqliteTable(
  "post_media",
  {
    id: id(),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    mediaId: text("media_id").notNull().references(() => media.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    altText: text("alt_text")
  },
  (t) => [
    uniqueIndex("post_media_uq").on(t.postId, t.mediaId),
    index("post_media_post_idx").on(t.postId, t.position)
  ]
);
var postLikes = sqliteTable(
  "post_likes",
  {
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: now("created_at").notNull()
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("post_likes_user_idx").on(t.userId, t.createdAt)
  ]
);
var comments = sqliteTable(
  "comments",
  {
    id: id(),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    parentId: text("parent_id"),
    body: text("body").notNull(),
    likeCount: integer("like_count").notNull().default(0),
    createdAt: now("created_at").notNull(),
    deletedAt: now("deleted_at")
  },
  (t) => [
    index("comments_post_idx").on(t.postId, t.createdAt),
    index("comments_parent_idx").on(t.parentId)
  ]
);
var commentLikes = sqliteTable(
  "comment_likes",
  {
    commentId: text("comment_id").notNull().references(() => comments.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: now("created_at").notNull()
  },
  (t) => [primaryKey({ columns: [t.commentId, t.userId] })]
);
var savedPosts = sqliteTable(
  "saved_posts",
  {
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: now("created_at").notNull()
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("saved_posts_user_idx").on(t.userId, t.createdAt)
  ]
);
var reposts = sqliteTable(
  "reposts",
  {
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: now("created_at").notNull()
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("reposts_user_idx").on(t.userId, t.createdAt),
    index("reposts_post_idx").on(t.postId)
  ]
);
var stories = sqliteTable(
  "stories",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    mediaId: text("media_id").notNull().references(() => media.id, { onDelete: "cascade" }),
    caption: text("caption").notNull().default(""),
    overlay: text("overlay"),
    audience: text("audience").notNull().default("default"),
    viewCount: integer("view_count").notNull().default(0),
    createdAt: now("created_at").notNull(),
    expiresAt: now("expires_at").notNull(),
    deletedAt: now("deleted_at")
  },
  (t) => [
    index("stories_user_idx").on(t.userId, t.createdAt),
    index("stories_expiry_idx").on(t.expiresAt)
  ]
);
var storyViews = sqliteTable(
  "story_views",
  {
    storyId: text("story_id").notNull().references(() => stories.id, { onDelete: "cascade" }),
    viewerId: text("viewer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    viewedAt: now("viewed_at").notNull()
  },
  (t) => [primaryKey({ columns: [t.storyId, t.viewerId] })]
);
var storyHighlights = sqliteTable(
  "story_highlights",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    coverMediaId: text("cover_media_id").references(() => media.id, { onDelete: "set null" }),
    position: integer("position").notNull().default(0),
    createdAt: now("created_at").notNull()
  },
  (t) => [index("highlights_user_idx").on(t.userId, t.position)]
);
var highlightItems = sqliteTable(
  "highlight_items",
  {
    id: id(),
    highlightId: text("highlight_id").notNull().references(() => storyHighlights.id, { onDelete: "cascade" }),
    storyId: text("story_id").notNull().references(() => stories.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0)
  },
  (t) => [uniqueIndex("highlight_items_uq").on(t.highlightId, t.storyId)]
);
var reels = sqliteTable(
  "reels",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    mediaId: text("media_id").notNull().references(() => media.id, { onDelete: "cascade" }),
    caption: text("caption").notNull().default(""),
    audioTitle: text("audio_title"),
    musicId: text("music_id"),
    likeCount: integer("like_count").notNull().default(0),
    commentCount: integer("comment_count").notNull().default(0),
    viewCount: integer("view_count").notNull().default(0),
    createdAt: now("created_at").notNull(),
    deletedAt: now("deleted_at")
  },
  (t) => [
    index("reels_user_idx").on(t.userId, t.createdAt),
    index("reels_created_idx").on(t.createdAt)
  ]
);
var reelLikes = sqliteTable(
  "reel_likes",
  {
    reelId: text("reel_id").notNull().references(() => reels.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: now("created_at").notNull()
  },
  (t) => [primaryKey({ columns: [t.reelId, t.userId] })]
);
var reelComments = sqliteTable(
  "reel_comments",
  {
    id: id(),
    reelId: text("reel_id").notNull().references(() => reels.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    parentId: text("parent_id"),
    createdAt: now("created_at").notNull(),
    deletedAt: now("deleted_at")
  },
  (t) => [index("reel_comments_reel_idx").on(t.reelId, t.createdAt)]
);
var savedReels = sqliteTable(
  "saved_reels",
  {
    reelId: text("reel_id").notNull().references(() => reels.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: now("created_at").notNull()
  },
  (t) => [primaryKey({ columns: [t.reelId, t.userId] })]
);
var reelViews = sqliteTable(
  "reel_views",
  {
    reelId: text("reel_id").notNull().references(() => reels.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    viewedAt: now("viewed_at").notNull()
  },
  (t) => [
    primaryKey({ columns: [t.reelId, t.userId] }),
    index("reel_views_user_idx").on(t.userId, t.viewedAt)
  ]
);
var conversations = sqliteTable(
  "conversations",
  {
    id: id(),
    isGroup: integer("is_group", { mode: "boolean" }).notNull().default(false),
    title: text("title"),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    lastMessageAt: now("last_message_at"),
    createdAt: now("created_at").notNull()
  },
  (t) => [index("conversations_recent_idx").on(t.lastMessageAt)]
);
var conversationParticipants = sqliteTable(
  "conversation_participants",
  {
    conversationId: text("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    joinedAt: now("joined_at").notNull(),
    lastReadAt: now("last_read_at"),
    unreadCount: integer("unread_count").notNull().default(0),
    isMuted: integer("is_muted", { mode: "boolean" }).notNull().default(false)
  },
  (t) => [
    primaryKey({ columns: [t.conversationId, t.userId] }),
    index("participants_user_idx").on(t.userId)
  ]
);
var messages = sqliteTable(
  "messages",
  {
    id: id(),
    conversationId: text("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    senderId: text("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull().default(""),
    /** Set when the message is a reply to, or share of, a story. */
    storyId: text("story_id").references(() => stories.id, { onDelete: "set null" }),
    clientId: text("client_id"),
    createdAt: now("created_at").notNull(),
    deletedAt: now("deleted_at")
  },
  (t) => [
    index("messages_conversation_idx").on(t.conversationId, t.createdAt),
    uniqueIndex("messages_client_uq").on(t.conversationId, t.clientId)
  ]
);
var messageAttachments = sqliteTable(
  "message_attachments",
  {
    id: id(),
    messageId: text("message_id").notNull().references(() => messages.id, { onDelete: "cascade" }),
    mediaId: text("media_id").notNull().references(() => media.id, { onDelete: "cascade" })
  },
  (t) => [index("attachments_message_idx").on(t.messageId)]
);
var notifications = sqliteTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => users.id, { onDelete: "cascade" }),
    type: text("type", {
      enum: [
        "follow",
        "follow_request",
        "follow_accepted",
        "like",
        "comment",
        "comment_like",
        "mention",
        "story_reaction",
        "message"
      ]
    }).notNull(),
    entityType: text("entity_type", {
      enum: ["post", "comment", "reel", "story", "user", "conversation"]
    }),
    entityId: text("entity_id"),
    preview: text("preview"),
    dedupeKey: text("dedupe_key"),
    readAt: now("read_at"),
    clearedAt: now("cleared_at"),
    createdAt: now("created_at").notNull()
  },
  (t) => [
    index("notifications_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("notifications_dedupe_uq").on(t.userId, t.dedupeKey)
  ]
);
var reports = sqliteTable(
  "reports",
  {
    id: id(),
    reporterId: text("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    targetType: text("target_type", {
      enum: ["post", "comment", "reel", "user", "message", "story"]
    }).notNull(),
    targetId: text("target_id").notNull(),
    reason: text("reason").notNull(),
    details: text("details"),
    status: text("status", { enum: ["open", "reviewing", "actioned", "dismissed"] }).notNull().default("open"),
    createdAt: now("created_at").notNull(),
    resolvedAt: now("resolved_at")
  },
  (t) => [
    index("reports_status_idx").on(t.status, t.createdAt),
    uniqueIndex("reports_uniq").on(t.reporterId, t.targetType, t.targetId)
  ]
);
var auditLogs = sqliteTable(
  "audit_logs",
  {
    id: id(),
    actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    meta: text("meta"),
    createdAt: now("created_at").notNull()
  },
  (t) => [index("audit_actor_idx").on(t.actorId, t.createdAt)]
);
var emailOutbox = sqliteTable(
  "email_outbox",
  {
    id: id(),
    to: text("to").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    template: text("template").notNull().default("generic"),
    status: text("status", { enum: ["queued", "sent", "failed"] }).notNull().default("queued"),
    error: text("error"),
    createdAt: now("created_at").notNull(),
    sentAt: now("sent_at")
  },
  (t) => [index("email_outbox_status_idx").on(t.status, t.createdAt)]
);
var jobs = sqliteTable(
  "jobs",
  {
    id: id(),
    kind: text("kind").notNull(),
    payload: text("payload"),
    runAt: now("run_at").notNull(),
    attempts: integer("attempts").notNull().default(0),
    status: text("status", { enum: ["pending", "done", "failed"] }).notNull().default("pending"),
    createdAt: now("created_at").notNull()
  },
  (t) => [index("jobs_due_idx").on(t.status, t.runAt)]
);

// src/db/client.ts
function createDb(d1) {
  return drizzle(d1, { schema: schema_exports });
}
__name(createDb, "createDb");
function db(c) {
  return createDb(c.env.DB);
}
__name(db, "db");

// ../node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
__name(isBytes, "isBytes");
var atitle = /* @__PURE__ */ __name((title2) => title2 ? `"${title2}" ` : "", "atitle");
function anumber(n, title2 = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle(title2) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle(title2) + "expected integer >= 0, got " + n);
  return n;
}
__name(anumber, "anumber");
function abytes(value, length, title2 = "") {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber(length, "length");
  const bytes = isBytes(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message = atitle(title2) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
}
__name(abytes, "abytes");
function ahash(h) {
  if (typeof h !== "function" || typeof h.create !== "function")
    throw new TypeError("expected hash wrapped by utils.createHasher");
  anumber(h.outputLen);
  anumber(h.blockLen);
  if (h.outputLen < 1 || h.blockLen < 1)
    throw new Error("hash blockLen / outputLen must be >= 1");
}
__name(ahash, "ahash");
var aobject = /* @__PURE__ */ __name((value, label) => {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new TypeError((label === "object" ? "" : `"${label}" `) + "expected object, got type=" + typeof value);
}, "aobject");
var aopts = /* @__PURE__ */ __name((value, label) => {
  aobject(value, label);
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null)
    throw new TypeError(`"${label}" expected plain object`);
  if (Object.hasOwn(value, "__proto__"))
    throw new TypeError(`"${label}.__proto__" is not allowed`);
}, "aopts");
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
__name(aexists, "aexists");
function aoutput(out, instance) {
  abytes(out, void 0, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
__name(aoutput, "aoutput");
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
__name(clean, "clean");
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
__name(createView, "createView");
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
__name(rotr, "rotr");
function nextTick2(onReject) {
  const host = globalThis;
  if (typeof host.scheduler?.yield === "function") {
    const promise = host.scheduler.yield();
    if (onReject)
      promise.catch(onReject);
    return promise;
  }
  return new Promise((resolve) => host.setTimeout(resolve, 0));
}
__name(nextTick2, "nextTick");
async function asyncLoop(iters, tick, cb, onReject) {
  anumber(iters, "iters");
  anumber(tick, "tick");
  if (typeof cb !== "function")
    throw new TypeError("callback must be a function");
  let ts = Date.now();
  for (let i = 0; i < iters; i++) {
    cb(i);
    const diff = Date.now() - ts;
    if (diff >= 0 && diff < tick)
      continue;
    await nextTick2(onReject);
    ts = Date.now();
  }
}
__name(asyncLoop, "asyncLoop");
function utf8ToBytes(str) {
  if (typeof str !== "string")
    throw new TypeError("string expected");
  const encoded = new TextEncoder().encode(str);
  try {
    return new Uint8Array(encoded);
  } finally {
    clean(encoded);
  }
}
__name(utf8ToBytes, "utf8ToBytes");
function kdfInputToBytes(data, errorTitle = "") {
  if (typeof data === "string")
    return utf8ToBytes(data);
  return abytes(data, void 0, errorTitle);
}
__name(kdfInputToBytes, "kdfInputToBytes");
function checkOpts(defaults, opts, title2 = "opts") {
  aopts(defaults, "defaults");
  if (opts !== void 0)
    aopts(opts, title2);
  const merged = Object.assign(/* @__PURE__ */ Object.create(null), defaults, opts);
  return merged;
}
__name(checkOpts, "checkOpts");
function createHasher(hashCons, info3 = {}) {
  if (typeof hashCons !== "function")
    throw new TypeError('"hashCons" expected function, got type=' + typeof hashCons);
  info3 = checkOpts({}, info3, "info");
  const hashC = /* @__PURE__ */ __name((msg, opts) => hashCons(opts).update(msg).digest(), "hashC");
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  Object.assign(hashC, info3);
  return Object.freeze(hashC);
}
__name(createHasher, "createHasher");
var oidNist = /* @__PURE__ */ __name((suffix) => ({
  // Current NIST hashAlgs suffixes used here fit in one DER subidentifier octet.
  // Larger suffix values would need base-128 OID encoding and a different length byte.
  oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
}), "oidNist");

// ../node_modules/@noble/hashes/hmac.js
var _HMAC = class {
  static {
    __name(this, "_HMAC");
  }
  oHash;
  iHash;
  blockLen;
  outputLen;
  canXOF = false;
  finished = false;
  destroyed = false;
  constructor(hash, key) {
    ahash(hash);
    abytes(key, void 0, "key");
    this.iHash = hash.create();
    if (typeof this.iHash.update !== "function")
      throw new Error("expected Hash instance");
    this.blockLen = this.iHash.blockLen;
    this.outputLen = this.iHash.outputLen;
    const blockLen = this.blockLen;
    const pad = new Uint8Array(blockLen);
    pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54;
    this.iHash.update(pad);
    this.oHash = hash.create();
    for (let i = 0; i < pad.length; i++)
      pad[i] ^= 54 ^ 92;
    this.oHash.update(pad);
    clean(pad);
  }
  update(buf) {
    aexists(this);
    this.iHash.update(buf);
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const buf = out.subarray(0, this.outputLen);
    this.iHash.digestInto(buf);
    this.oHash.update(buf);
    this.oHash.digestInto(buf);
    this.destroy();
  }
  digest() {
    const out = new Uint8Array(this.oHash.outputLen);
    this.digestInto(out);
    return out;
  }
  _cloneInto(to) {
    to ||= Object.create(Object.getPrototypeOf(this), {});
    const { oHash, iHash, finished, destroyed, blockLen, outputLen, canXOF } = this;
    to = to;
    to.finished = finished;
    to.destroyed = destroyed;
    to.blockLen = blockLen;
    to.outputLen = outputLen;
    to.canXOF = canXOF;
    to.oHash = oHash._cloneInto(to.oHash);
    to.iHash = iHash._cloneInto(to.iHash);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
  destroy() {
    this.destroyed = true;
    this.oHash.destroy();
    this.iHash.destroy();
  }
};
var hmac = /* @__PURE__ */ (() => {
  const hmac_ = /* @__PURE__ */ __name(((hash, key, message) => new _HMAC(hash, key).update(message).digest()), "hmac_");
  hmac_.create = (hash, key) => new _HMAC(hash, key);
  return hmac_;
})();

// ../node_modules/@noble/hashes/pbkdf2.js
function pbkdf2Init(hash, _password, _salt, _opts) {
  ahash(hash);
  const opts = checkOpts({ dkLen: 32, asyncTick: 10 }, _opts);
  const { c, dkLen, asyncTick } = opts;
  anumber(c, "c");
  anumber(dkLen, "dkLen");
  anumber(asyncTick, "asyncTick");
  if (c < 1)
    throw new Error('"c" (iterations) must be >= 1');
  if (dkLen < 1)
    throw new Error('"dkLen" must be >= 1');
  if (dkLen > (2 ** 32 - 1) * hash.outputLen)
    throw new Error("derived key too long");
  const p = kdfInputToBytes(_password, "password");
  try {
    const s = kdfInputToBytes(_salt, "salt");
    try {
      const DK = new Uint8Array(dkLen);
      const { iHash, oHash, outputLen } = hmac.create(hash, p);
      const u = new Uint8Array(outputLen);
      const eng = pbkdf2Engine(iHash, oHash, s, u);
      return { c, dkLen, asyncTick, DK, outputLen, eng };
    } finally {
      if (typeof _salt === "string")
        clean(s);
    }
  } finally {
    if (typeof _password === "string")
      clean(p);
  }
}
__name(pbkdf2Init, "pbkdf2Init");
function pbkdf2Engine(iHash, oHash, salt, u) {
  const counter = new Uint8Array(4);
  const view = createView(counter);
  const salted = iHash._cloneInto().update(salt);
  const work = oHash._cloneInto();
  const iClone = iHash._cloneInto;
  const oClone = oHash._cloneInto;
  return {
    u1: /* @__PURE__ */ __name((ti, Ti) => {
      view.setInt32(0, ti, false);
      salted._cloneInto(work).update(counter).digestInto(u);
      oHash._cloneInto(work).update(u).digestInto(u);
      Ti.set(u.subarray(0, Ti.length));
    }, "u1"),
    // Whole `F` inner loop for the sync variant: one optimized function owns the hot loop.
    rounds: /* @__PURE__ */ __name((c, Ti) => {
      for (let ui = 1; ui < c; ui++) {
        iClone.call(iHash, work).update(u).digestInto(u);
        oClone.call(oHash, work).update(u).digestInto(u);
        for (let i = 0; i < Ti.length; i++)
          Ti[i] ^= u[i];
      }
    }, "rounds"),
    output: /* @__PURE__ */ __name((DK) => {
      iHash.destroy();
      oHash.destroy();
      salted.destroy();
      work.destroy();
      clean(u);
      return DK;
    }, "output")
  };
}
__name(pbkdf2Engine, "pbkdf2Engine");
async function pbkdf2Async(hash, password, salt, opts) {
  const { c, dkLen, asyncTick, DK, outputLen, eng } = pbkdf2Init(hash, password, salt, opts);
  const abort2 = /* @__PURE__ */ __name(() => {
    eng.output(DK);
    clean(DK);
  }, "abort");
  for (let ti = 1, pos = 0; pos < dkLen; ti++, pos += outputLen) {
    const Ti = DK.subarray(pos, pos + outputLen);
    eng.u1(ti, Ti);
    await asyncLoop(c - 1, asyncTick, () => {
      eng.rounds(2, Ti);
    }, abort2);
  }
  return eng.output(DK);
}
__name(pbkdf2Async, "pbkdf2Async");

// ../node_modules/@noble/hashes/_u64.js
var fromNumH = /* @__PURE__ */ __name((n) => n / 2 ** 32 | 0, "fromNumH");
var fromNumL = /* @__PURE__ */ __name((n) => n >>> 0, "fromNumL");
function setU64FromNum(view, byteOffset, n, isLE) {
  const h = fromNumH(n);
  const l = fromNumL(n);
  view.setUint32(byteOffset, isLE ? l : h, isLE);
  view.setUint32(byteOffset + 4, isLE ? h : l, isLE);
}
__name(setU64FromNum, "setU64FromNum");

// ../node_modules/@noble/hashes/_md.js
function Chi(a, b, c) {
  return a & b ^ ~a & c;
}
__name(Chi, "Chi");
function Maj(a, b, c) {
  return a & b ^ a & c ^ b & c;
}
__name(Maj, "Maj");
var HashMD = class {
  static {
    __name(this, "HashMD");
  }
  blockLen;
  outputLen;
  canXOF = false;
  padOffset;
  isLE;
  // For partial updates less than block size
  buffer;
  view;
  finished = false;
  length = 0;
  pos = 0;
  destroyed = false;
  constructor(blockLen, outputLen, padOffset, isLE) {
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    let processed = false;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        processed = true;
        continue;
      }
      buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
        processed = true;
      }
    }
    this.length += data.length;
    if (processed)
      this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    buffer.fill(0, pos);
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      buffer.fill(0);
    }
    setU64FromNum(view, blockLen - 8, this.length * 8, isLE);
    this.process(view, 0);
    this.roundClean();
    const oview = out === buffer ? view : createView(out);
    const len = this.outputLen;
    const outLen = len / 4;
    const state = this.get();
    if (len % 4 || outLen > state.length)
      throw new Error("invalid outputLen");
    for (let i = 0; i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneIntoMeta(to) {
    const { buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (pos)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);

// ../node_modules/@noble/hashes/sha2.js
var SHA256_K = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
var SHA2_32B = class extends HashMD {
  static {
    __name(this, "SHA2_32B");
  }
  // We cannot use array here since array allows indexing by variable
  // which means optimizer/compiler cannot use registers.
  // Numeric initializers matter: starting the fields as `undefined` changes
  // V8's field representation and makes sha256 3x slower (measured).
  A = 0;
  B = 0;
  C = 0;
  D = 0;
  E = 0;
  F = 0;
  G = 0;
  H = 0;
  constructor(outputLen, IV) {
    super(64, outputLen, 8, false);
    this.A = IV[0] | 0;
    this.B = IV[1] | 0;
    this.C = IV[2] | 0;
    this.D = IV[3] | 0;
    this.E = IV[4] | 0;
    this.F = IV[5] | 0;
    this.G = IV[6] | 0;
    this.H = IV[7] | 0;
  }
  get() {
    const { A, B, C, D, E, F, G, H } = this;
    return [A, B, C, D, E, F, G, H];
  }
  // prettier-ignore
  set(A, B, C, D, E, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  _cloneInto(to) {
    (to ||= new this.constructor()).set(...this.get());
    return this._cloneIntoMeta(to);
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W[i] = view.getUint32(offset, false);
    for (let i = 16; i < 64; i++) {
      const W15 = SHA256_W[i - 15];
      const W2 = SHA256_W[i - 2];
      const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
      const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
      SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
    }
    let { A, B, C, D, E, F, G, H } = this;
    for (let i = 0; i < 64; i++) {
      const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
      const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
      const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
      const T2 = sigma0 + Maj(A, B, C) | 0;
      H = G;
      G = F;
      F = E;
      E = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E, F, G, H);
  }
  roundClean() {
    clean(SHA256_W);
  }
  destroy() {
    this.destroyed = true;
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean(this.buffer);
  }
};
var _SHA256 = class extends SHA2_32B {
  static {
    __name(this, "_SHA256");
  }
  constructor() {
    super(32, SHA256_IV);
  }
};
var sha2562 = /* @__PURE__ */ createHasher(
  () => new _SHA256(),
  /* @__PURE__ */ oidNist(1)
);

// src/lib/crypto.ts
var enc = new TextEncoder();
var WORKERS_PBKDF2_LIMIT = 1e5;
var DEFAULT_PBKDF2_ITERATIONS = 21e4;
function toBase64Url(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(toBase64Url, "toBase64Url");
function fromBase64Url(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(padded + "=".repeat((4 - padded.length % 4) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
__name(fromBase64Url, "fromBase64Url");
function randomBytes(length) {
  const out = new Uint8Array(length);
  crypto.getRandomValues(out);
  return out;
}
__name(randomBytes, "randomBytes");
function randomToken(bytes = 32) {
  return toBase64Url(randomBytes(bytes));
}
__name(randomToken, "randomToken");
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
__name(safeEqual, "safeEqual");
async function sha256Hex(input) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(sha256Hex, "sha256Hex");
async function pbkdf2(password, salt, iterations, bits) {
  if (iterations > WORKERS_PBKDF2_LIMIT) {
    return pbkdf2Async(sha2562, enc.encode(password), salt, { c: iterations, dkLen: bits / 8 });
  }
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits"
  ]);
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    key,
    bits
  );
  return new Uint8Array(derived);
}
__name(pbkdf2, "pbkdf2");
async function hashPassword(password, iterations = DEFAULT_PBKDF2_ITERATIONS) {
  const salt = randomBytes(16);
  const hash = await pbkdf2(password, salt, iterations, 256);
  return `pbkdf2$sha256$${iterations}$${toBase64Url(salt)}$${toBase64Url(hash)}`;
}
__name(hashPassword, "hashPassword");
async function verifyPassword(password, stored) {
  const parts = stored.split("$");
  if (parts.length !== 5 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[2]);
  if (!Number.isFinite(iterations) || iterations < 1e3) return false;
  const salt = fromBase64Url(parts[3]);
  const expected = parts[4];
  const actual = toBase64Url(await pbkdf2(password, salt, iterations, 256));
  return safeEqual(actual, expected);
}
__name(verifyPassword, "verifyPassword");
function newOpaqueToken() {
  const token = randomToken(32);
  return { token, hashPromise: sha256Hex(token) };
}
__name(newOpaqueToken, "newOpaqueToken");

// ../node_modules/hono/dist/utils/cookie.js
var validCookieNameRegEx = /^[\w!#$%&'*.^`|~+-]+$/;
var relaxedCookieNameRegEx = /^[!#-:<>-[\]-~]+$/;
var validCookieValueRegEx = /^[ !#-:<-[\]-~]*$/;
var trimCookieWhitespace = /* @__PURE__ */ __name((value) => {
  let start = 0;
  let end = value.length;
  while (start < end) {
    const charCode = value.charCodeAt(start);
    if (charCode !== 32 && charCode !== 9) break;
    start++;
  }
  while (end > start) {
    const charCode = value.charCodeAt(end - 1);
    if (charCode !== 32 && charCode !== 9) break;
    end--;
  }
  return start === 0 && end === value.length ? value : value.slice(start, end);
}, "trimCookieWhitespace");
var parse = /* @__PURE__ */ __name((cookie, name) => {
  if (name && cookie.indexOf(name) === -1) return {};
  const pairs = cookie.split(";");
  const parsedCookie = /* @__PURE__ */ Object.create(null);
  for (const pairStr of pairs) {
    const valueStartPos = pairStr.indexOf("=");
    if (valueStartPos === -1) continue;
    const cookieName = trimCookieWhitespace(pairStr.substring(0, valueStartPos));
    if (name && name !== cookieName || !relaxedCookieNameRegEx.test(cookieName) || cookieName in parsedCookie) continue;
    let cookieValue = trimCookieWhitespace(pairStr.substring(valueStartPos + 1));
    if (cookieValue.startsWith('"') && cookieValue.endsWith('"')) cookieValue = cookieValue.slice(1, -1);
    if (validCookieValueRegEx.test(cookieValue)) {
      parsedCookie[cookieName] = tryDecodeURIComponent(cookieValue);
      if (name) break;
    }
  }
  return parsedCookie;
}, "parse");
var _serialize = /* @__PURE__ */ __name((name, value, opt = {}) => {
  if (!validCookieNameRegEx.test(name)) throw new Error("Invalid cookie name");
  let cookie = `${name}=${value}`;
  if (/^__secure-/i.test(name) && !opt.secure) throw new Error("__Secure- Cookie must have Secure attributes");
  if (/^__host-/i.test(name)) {
    if (!opt.secure) throw new Error("__Host- Cookie must have Secure attributes");
    if (opt.path !== "/") throw new Error('__Host- Cookie must have Path attributes with "/"');
    if (opt.domain) throw new Error("__Host- Cookie must not have Domain attributes");
  }
  for (const key of [
    "domain",
    "path",
    "sameSite",
    "priority"
  ]) if (opt[key] && /[;\r\n]/.test(opt[key])) throw new Error(`${key} must not contain ";", "\\r", or "\\n"`);
  if (opt && typeof opt.maxAge === "number" && opt.maxAge >= 0) {
    if (opt.maxAge > 3456e4) throw new Error("Cookies Max-Age SHOULD NOT be greater than 400 days (34560000 seconds) in duration.");
    cookie += `; Max-Age=${opt.maxAge | 0}`;
  }
  if (opt.domain && opt.prefix !== "host") cookie += `; Domain=${opt.domain}`;
  if (opt.path) cookie += `; Path=${opt.path}`;
  if (opt.expires) {
    if (opt.expires.getTime() - Date.now() > 3456e7) throw new Error("Cookies Expires SHOULD NOT be greater than 400 days (34560000 seconds) in the future.");
    cookie += `; Expires=${opt.expires.toUTCString()}`;
  }
  if (opt.httpOnly) cookie += "; HttpOnly";
  if (opt.secure) cookie += "; Secure";
  if (opt.sameSite) cookie += `; SameSite=${opt.sameSite.charAt(0).toUpperCase() + opt.sameSite.slice(1)}`;
  if (opt.priority) cookie += `; Priority=${opt.priority.charAt(0).toUpperCase() + opt.priority.slice(1)}`;
  if (opt.partitioned) {
    if (!opt.secure) throw new Error("Partitioned Cookie must have Secure attributes");
    cookie += "; Partitioned";
  }
  return cookie;
}, "_serialize");
var serialize = /* @__PURE__ */ __name((name, value, opt) => {
  value = encodeURIComponent(value);
  return _serialize(name, value, opt);
}, "serialize");

// ../node_modules/hono/dist/helper/cookie/index.js
var getCookie = /* @__PURE__ */ __name((c, key, prefix) => {
  const cookie = c.req.raw.headers.get("Cookie");
  if (typeof key === "string") {
    if (!cookie) return;
    let finalKey = key;
    if (prefix === "secure") finalKey = "__Secure-" + key;
    else if (prefix === "host") finalKey = "__Host-" + key;
    return parse(cookie, finalKey)[finalKey];
  }
  if (!cookie) return {};
  return parse(cookie);
}, "getCookie");
var generateCookie = /* @__PURE__ */ __name((name, value, opt) => {
  let cookie;
  if (opt?.prefix === "secure") cookie = serialize("__Secure-" + name, value, {
    path: "/",
    ...opt,
    secure: true
  });
  else if (opt?.prefix === "host") cookie = serialize("__Host-" + name, value, {
    ...opt,
    path: "/",
    secure: true,
    domain: void 0
  });
  else cookie = serialize(name, value, {
    path: "/",
    ...opt
  });
  return cookie;
}, "generateCookie");
var setCookie = /* @__PURE__ */ __name((c, name, value, opt) => {
  const cookie = generateCookie(name, value, opt);
  c.header("Set-Cookie", cookie, { append: true });
}, "setCookie");
var deleteCookie = /* @__PURE__ */ __name((c, name, opt) => {
  const deletedCookie = getCookie(c, name, opt?.prefix);
  setCookie(c, name, "", {
    ...opt,
    maxAge: 0
  });
  return deletedCookie;
}, "deleteCookie");

// src/lib/http.ts
function readSessionCookie(c) {
  return getCookie(c, SESSION.cookieName) ?? null;
}
__name(readSessionCookie, "readSessionCookie");
function writeSessionCookie(c, token, maxAgeSeconds) {
  const secure = new URL(c.env.APP_ORIGIN).protocol === "https:";
  const sameSite = secure ? "none" : "Lax";
  setCookie(c, SESSION.cookieName, token, {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    maxAge: maxAgeSeconds
  });
}
__name(writeSessionCookie, "writeSessionCookie");
function clearSessionCookie(c) {
  deleteCookie(c, SESSION.cookieName, { path: "/" });
}
__name(clearSessionCookie, "clearSessionCookie");
function encodeCursor(createdAt, id2) {
  return btoa(JSON.stringify([createdAt, id2])).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(encodeCursor, "encodeCursor");
function decodeCursor(raw2) {
  if (!raw2) return null;
  try {
    const padded = raw2.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(padded + "=".repeat((4 - padded.length % 4) % 4));
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed) || parsed.length !== 2) return null;
    const [createdAt, id2] = parsed;
    if (typeof createdAt !== "number" || typeof id2 !== "string") return null;
    return { createdAt, id: id2 };
  } catch {
    return null;
  }
}
__name(decodeCursor, "decodeCursor");
function clampLimit(limit) {
  if (!limit || !Number.isFinite(limit)) return PAGE_SIZE.default;
  return Math.min(Math.max(Math.trunc(limit), 1), PAGE_SIZE.max);
}
__name(clampLimit, "clampLimit");

// src/middleware/auth.ts
async function loadSession(c) {
  const token = readSessionCookie(c);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const nowMs = Date.now();
  const rows = await db(c).select({
    sessionId: sessions.id,
    userId: users.id,
    username: users.username,
    email: users.email,
    fullName: users.fullName,
    isPrivate: users.isPrivate,
    status: users.status,
    avatarMediaId: userProfiles.avatarMediaId,
    theme: userSettings.theme,
    expiresAt: sessions.expiresAt,
    lastSeenAt: sessions.lastSeenAt
  }).from(sessions).innerJoin(users, eq(users.id, sessions.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).leftJoin(userSettings, eq(userSettings.userId, users.id)).where(
    and(
      eq(sessions.tokenHash, tokenHash),
      isNull(sessions.revokedAt),
      gt(sessions.expiresAt, nowMs),
      eq(users.status, "active")
    )
  ).limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    user: {
      id: row.userId,
      username: row.username,
      email: row.email,
      fullName: row.fullName,
      avatarMediaId: row.avatarMediaId ?? null,
      isPrivate: Boolean(row.isPrivate),
      theme: row.theme ?? "system",
      sessionId: row.sessionId
    },
    expiresAt: row.expiresAt,
    lastSeenAt: row.lastSeenAt
  };
}
__name(loadSession, "loadSession");
var optionalAuth = createMiddleware(async (c, next) => {
  const loaded = await loadSession(c);
  c.set("user", loaded?.user ?? null);
  if (loaded) {
    const nowMs = Date.now();
    if (nowMs - loaded.lastSeenAt > SESSION.refreshAfterSeconds * 1e3) {
      await db(c).update(sessions).set({ lastSeenAt: nowMs }).where(eq(sessions.id, loaded.user.sessionId));
    }
  }
  await next();
});
var requireAuth = createMiddleware(async (c, next) => {
  if (!c.get("user")) {
    const loaded = await loadSession(c);
    if (!loaded) throw unauthorized();
    c.set("user", loaded.user);
  }
  await next();
});
function currentUser(c) {
  const user = c.get("user");
  if (!user) throw unauthorized();
  return user;
}
__name(currentUser, "currentUser");

// src/middleware/errors.ts
function errorBody(code, message, fields) {
  return { error: fields ? { code, message, fields } : { code, message } };
}
__name(errorBody, "errorBody");
const registrationFailureFields = ["fullName", "username", "email", "password", "confirmPassword", "acceptTerms", "_"];
const registrationFailureIssues = ["name_required", "username_short", "username_invalid", "username_reserved", "username_taken", "email_invalid", "email_taken", "password_short", "password_mismatch", "terms_required", "invalid_json"];
function registrationIssueCodes(fields) {
  const codes = [];
  for (const [field, value] of Object.entries(fields || {})) {
    const msg = String(value).toLowerCase();
    let code;
    if (field === "fullName" && /required/.test(msg)) code = "name_required";
    if (field === "username") code = /taken/.test(msg) ? "username_taken" : /reserved|cannot use/.test(msg) ? "username_reserved" : /at least/.test(msg) ? "username_short" : "username_invalid";
    if (field === "email") code = /already exists|already in use/.test(msg) ? "email_taken" : "email_invalid";
    if (field === "password" && /at least/.test(msg)) code = "password_short";
    if (field === "confirmPassword" && /match/.test(msg)) code = "password_mismatch";
    if (field === "acceptTerms") code = "terms_required";
    if (field === "_" && /valid json/.test(msg)) code = "invalid_json";
    if (code) codes.push(code);
  }
  return [...new Set(codes)];
}
async function recordRegistrationFailure(c, meta) {
  try {
    await db(c).insert(auditLogs).values({
      id: nextId(), action: "registration.failed", entityType: "registration",
      meta: JSON.stringify(meta), createdAt: Date.now()
    });
  } catch {
    console.error("registration_failure_record_unavailable");
  }
}
async function onApiError(err, c) {
  const requestId = c.get("requestId");
  if (c.req.method === "POST" && c.req.path === "/api/auth/register") {
    const fields = err instanceof AppError && err.fields ? Object.keys(err.fields).filter((field) => registrationFailureFields.includes(field)) : [];
    const status = err instanceof AppError || err instanceof HTTPException ? err.status : 500;
    const reason = status === 429 ? "rate_limited" : status === 409 ? "already_exists" : status === 422 ? "validation" : status === 400 ? "rejected" : "server_error";
    const issues = err instanceof AppError ? registrationIssueCodes(err.fields) : [];
    await recordRegistrationFailure(c, { source: "server", reason, fields, issues, requestId });
  }
  if (err instanceof AppError) {
    return c.json(errorBody(err.code, err.message, err.fields), err.status);
  }
  if (err instanceof HTTPException) {
    const status = err.status;
    const code = status === 401 ? API_ERROR_CODES.UNAUTHORIZED : status === 403 ? API_ERROR_CODES.FORBIDDEN : status === 404 ? API_ERROR_CODES.NOT_FOUND : API_ERROR_CODES.BAD_REQUEST;
    return c.json(errorBody(code, err.message || "Request failed"), status);
  }
  const message = err instanceof Error ? err.message : String(err);
  if (/UNIQUE constraint failed/i.test(message)) {
    return c.json(errorBody(API_ERROR_CODES.CONFLICT, "That record already exists"), 409);
  }
  if (/FOREIGN KEY constraint failed/i.test(message)) {
    return c.json(errorBody(API_ERROR_CODES.BAD_REQUEST, "Referenced record is missing"), 400);
  }
  console.error(JSON.stringify({ level: "error", requestId, message, stack: err instanceof Error ? err.stack : void 0 }));
  return c.json(errorBody(API_ERROR_CODES.INTERNAL, "Something went wrong on our side"), 500);
}
__name(onApiError, "onApiError");
function notFoundHandler2(c) {
  return c.json(errorBody(API_ERROR_CODES.NOT_FOUND, `No route for ${c.req.method} ${c.req.path}`), 404);
}
__name(notFoundHandler2, "notFoundHandler");

// src/lib/validate.ts
function parseOrThrow(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) {
    const path = issue.path.length ? issue.path.join(".") : "_";
    if (!fields[path]) fields[path] = issue.message;
  }
  throw validationError(fields);
}
__name(parseOrThrow, "parseOrThrow");
async function jsonBody(c) {
  try {
    return await c.req.json();
  } catch {
    throw validationError({ _: "Request body must be valid JSON" });
  }
}
__name(jsonBody, "jsonBody");

// src/middleware/rate-limit.ts
function clientIp(c) {
  return c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? c.req.header("x-real-ip") ?? "127.0.0.1";
}
__name(clientIp, "clientIp");
function rateLimit(opts) {
  return createMiddleware(async (c, next) => {
    const identity = opts.key ? opts.key(c) : await sha256Hex(`${clientIp(c)}|${c.req.header("user-agent") ?? ""}`);
    if (!identity) return next();
    const id2 = c.env.RATE_LIMITER.idFromName(`${opts.bucket}:${identity}`);
    const stub = c.env.RATE_LIMITER.get(id2);
    const result = await stub.take("default", opts.limit, opts.windowMs);
    c.header("X-RateLimit-Limit", String(opts.limit));
    c.header("X-RateLimit-Remaining", String(result.remaining));
    if (!result.ok) {
      c.header("Retry-After", String(result.retryAfter));
      throw rateLimited(`Too many attempts. Try again in ${result.retryAfter}s.`);
    }
    await next();
  });
}
__name(rateLimit, "rateLimit");

// src/services/audit.ts
async function audit(c, entry) {
  try {
    await db(c).insert(auditLogs).values({
      id: nextId(),
      actorId: entry.actorId ?? null,
      action: entry.action,
      entityType: entry.entityType ?? null,
      entityId: entry.entityId ?? null,
      ipHash: null,
      userAgent: (c.req.header("user-agent") ?? "").slice(0, 255),
      meta: entry.meta ? JSON.stringify(entry.meta) : null,
      createdAt: Date.now()
    });
  } catch (err) {
    console.error("audit_write_failed", entry.action, err);
  }
}
__name(audit, "audit");

// src/services/email.ts
async function queueEmail(c, job) {
  const id2 = nextId();
  try {
    await db(c).insert(emailOutbox).values({
      id: id2,
      to: job.to,
      subject: job.subject,
      body: job.body,
      template: job.template ?? "generic",
      createdAt: Date.now()
    });
    await trySend(c, id2);
  } catch (err) {
    console.error("email_queue_failed", err);
  }
}
__name(queueEmail, "queueEmail");
async function trySend(c, id2) {
  const apiKey = c.env.RESEND_API_KEY;
  if (!apiKey) return;
  const rows = await db(c).select().from(emailOutbox).where(eq(emailOutbox.id, id2)).limit(1);
  const row = rows[0];
  if (!row) return;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: c.env.EMAIL_FROM, to: row.to, subject: row.subject, text: row.body })
    });
    const nowMs = Date.now();
    if (!res.ok) {
      await db(c).update(emailOutbox).set({ status: "failed", error: (await res.text()).slice(0, 500) }).where(eq(emailOutbox.id, id2));
      return;
    }
    await db(c).update(emailOutbox).set({ status: "sent", sentAt: nowMs }).where(eq(emailOutbox.id, id2));
  } catch (err) {
    await db(c).update(emailOutbox).set({ status: "failed", error: String(err).slice(0, 500) }).where(eq(emailOutbox.id, id2));
  }
}
__name(trySend, "trySend");

// src/services/urls.ts
function mediaUrl(mediaId) {
  return mediaId ? `/media/${mediaId}` : null;
}
__name(mediaUrl, "mediaUrl");
function thumbUrl(mediaId) {
  return mediaId ? `/media/${mediaId}?variant=thumb` : null;
}
__name(thumbUrl, "thumbUrl");
function avatarUrl(mediaId) {
  return mediaId ? `/media/${mediaId}?variant=avatar` : null;
}
__name(avatarUrl, "avatarUrl");

// src/services/auth.ts
function serializeUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    fullName: row.fullName,
    avatarUrl: mediaUrl(row.avatarMediaId ?? null),
    bio: row.bio ?? "",
    website: row.website ?? "",
    isPrivate: Boolean(row.isPrivate),
    isVerified: Boolean(row.isVerified),
    badgeColor: row.verificationColor ?? "blue",
    theme: row.theme ?? "system",
    stats: {
      posts: row.postsCount ?? 0,
      followers: row.followersCount ?? 0,
      following: row.followingCount ?? 0
    }
  };
}
__name(serializeUser, "serializeUser");
async function isUsernameTaken(c, username) {
  const rows = await db(c).select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
  return rows.length > 0;
}
__name(isUsernameTaken, "isUsernameTaken");
async function isEmailTaken(c, email) {
  const rows = await db(c).select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  return rows.length > 0;
}
__name(isEmailTaken, "isEmailTaken");
async function prepareSession(c, userId, remember) {
  const { token, hashPromise } = newOpaqueToken();
  const tokenHash = await hashPromise;
  const maxAge = remember ? SESSION.ttlSeconds : SESSION.ttlShortSeconds;
  const nowMs = Date.now();
  return {
    token,
    maxAge,
    values: {
      id: nextId(),
      userId,
      tokenHash,
      userAgent: (c.req.header("user-agent") ?? "").slice(0, 255),
      ipHash: await sha256Hex(c.req.header("cf-connecting-ip") ?? "127.0.0.1"),
      createdAt: nowMs,
      lastSeenAt: nowMs,
      expiresAt: nowMs + maxAge * 1e3
    }
  };
}
async function createSession(c, userId, remember) {
  const session = await prepareSession(c, userId, remember);
  await db(c).insert(sessions).values(session.values);
  return { token: session.token, maxAge: session.maxAge };
}
__name(createSession, "createSession");
async function registerUser(c, input) {
  const conn = db(c);
  const nowMs = Date.now();
  const userId = nextId();
  // The name ALIX is reserved for the official account. No new account may
  // use it in the username or the display name; existing accounts keep working.
  if (/alix/i.test(input.username) || /alix/i.test(input.fullName)) {
    const fields = {};
    if (/alix/i.test(input.username)) fields.username = "Accounts cannot use \"ALIX\" in the username";
    if (/alix/i.test(input.fullName)) fields.fullName = "Accounts cannot use \"ALIX\" in the name";
    throw badRequest("Accounts cannot use \"ALIX\" in the name", fields);
  }
  if (await isUsernameTaken(c, input.username)) {
    throw conflict("That username is already taken", { username: "That username is already taken" });
  }
  if (await isEmailTaken(c, input.email)) {
    throw conflict("An account with that email already exists", {
      email: "An account with that email already exists"
    });
  }
  const iterations = Number(c.env.PBKDF2_ITERATIONS ?? 21e4);
  const passwordHash = await hashPassword(input.password, iterations);
  const session = await prepareSession(c, userId, true);
  const statements = [
    conn.insert(users).values({
      id: userId,
      username: input.username,
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      onboardingState: "pending",
      createdAt: nowMs,
      updatedAt: nowMs
    }),
    conn.insert(userProfiles).values({ userId, updatedAt: nowMs }),
    conn.insert(userSettings).values({ userId, updatedAt: nowMs }),
    conn.insert(notificationPreferences).values({ userId }),
    conn.insert(sessions).values(session.values)
  ];
  // Creating an account and its first session must succeed or fail together.
  await conn.batch(statements);
  const { token, maxAge } = session;
  const followingCount = await c.env.DB.prepare("SELECT following_count FROM users WHERE id=?").bind(userId).first("following_count");
  await audit(c, { action: "user.register", entityType: "user", entityId: userId, actorId: userId });
  if (c.env.EMAIL) {
    const verification = Promise.resolve().then(() => c.env.EMAIL.fetch("https://alix-email.geraldmariba.workers.dev/send-verify", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: input.email })
    })).then((response) => { if (!response.ok) console.error("verification_email_failed", response.status); })
      .catch(() => console.error("verification_email_unavailable"));
    c.executionCtx.waitUntil(verification);
  } else await queueEmail(c, {
    to: input.email,
    subject: "Welcome to ALIX",
    template: "welcome",
    body: `Hi ${input.fullName},

Your ALIX account (@${input.username}) is ready.

\u2014 ALIX`
  });
  return {
    user: serializeUser({
      id: userId,
      username: input.username,
      email: input.email,
      fullName: input.fullName,
      isPrivate: false,
      isVerified: false,
      followingCount,
      theme: "system"
    }),
    token,
    maxAge
  };
}
__name(registerUser, "registerUser");
async function loginUser(c, input) {
  const conn = db(c);
  const identifier = input.identifier.toLowerCase();
  const rows = await conn.select({
    id: users.id,
    username: users.username,
    email: users.email,
    fullName: users.fullName,
    passwordHash: users.passwordHash,
    status: users.status,
    isPrivate: users.isPrivate,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor,
    avatarMediaId: userProfiles.avatarMediaId,
    bio: userProfiles.bio,
    website: userProfiles.website,
    theme: userSettings.theme,
    followersCount: users.followersCount,
    followingCount: users.followingCount,
    postsCount: users.postsCount
  }).from(users).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).leftJoin(userSettings, eq(userSettings.userId, users.id)).where(or(eq(users.email, identifier), eq(users.username, identifier))).limit(1);
  const row = rows[0];
  const storedHash = row?.passwordHash ?? "pbkdf2$sha256$210000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  const ok = await verifyPassword(input.password, storedHash);
  if (!row || !ok) throw unauthorized("Email/username or password is incorrect");
  if (row.status !== "active") {
    throw unauthorized("This account is deactivated. Contact support to restore it.");
  }
  const { token, maxAge } = await createSession(c, row.id, input.remember);
  await audit(c, { action: "user.login", entityType: "user", entityId: row.id, actorId: row.id });
  return { user: serializeUser(row), token, maxAge };
}
__name(loginUser, "loginUser");
async function revokeSession(c, sessionId) {
  await db(c).update(sessions).set({ revokedAt: Date.now() }).where(eq(sessions.id, sessionId));
}
__name(revokeSession, "revokeSession");
async function revokeAllOtherSessions(c, userId, keepSessionId) {
  await db(c).update(sessions).set({ revokedAt: Date.now() }).where(and(eq(sessions.userId, userId), sql`${sessions.id} <> ${keepSessionId}`));
}
__name(revokeAllOtherSessions, "revokeAllOtherSessions");
async function loadSessionUser(c, userId) {
  const rows = await db(c).select({
    id: users.id,
    username: users.username,
    email: users.email,
    fullName: users.fullName,
    isPrivate: users.isPrivate,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor,
    avatarMediaId: userProfiles.avatarMediaId,
    bio: userProfiles.bio,
    website: userProfiles.website,
    theme: userSettings.theme,
    followersCount: users.followersCount,
    followingCount: users.followingCount,
    postsCount: users.postsCount
  }).from(users).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).leftJoin(userSettings, eq(userSettings.userId, users.id)).where(eq(users.id, userId)).limit(1);
  const row = rows[0];
  return row ? serializeUser(row) : null;
}
__name(loadSessionUser, "loadSessionUser");

// src/routes/auth.ts
var auth = new Hono3();
var loginLimit = rateLimit({ bucket: "login", limit: 8, windowMs: 5 * 60 * 1e3 });
var registerLimit = rateLimit({ bucket: "register", limit: 5, windowMs: 60 * 60 * 1e3 });
var forgotLimit = rateLimit({ bucket: "forgot", limit: 4, windowMs: 30 * 60 * 1e3 });
// Client validation can prevent a registration request from reaching the server.
// Accept only fixed diagnostic codes, never submitted values or free text.
auth.post("/register-failure", rateLimit({ bucket: "registration_diagnostic", limit: 30, windowMs: 60 * 1e3 }), async (c) => {
  const body = await jsonBody(c);
  const reasons = ["validation", "account_limit", "account_check", "connection"];
  const sources = ["registration_form", "additional_account"];
  if (!body || !reasons.includes(body.reason) || !sources.includes(body.source) || !Array.isArray(body.fields) || body.fields.length > registrationFailureFields.length || body.fields.some((field) => !registrationFailureFields.includes(field)) || !Array.isArray(body.issues) || body.issues.length > registrationFailureIssues.length || body.issues.some((issue) => !registrationFailureIssues.includes(issue))) {
    throw badRequest("Invalid registration diagnostic");
  }
  await recordRegistrationFailure(c, { source: body.source, reason: body.reason, fields: [...new Set(body.fields)], issues: [...new Set(body.issues)] });
  return c.json({ ok: true });
});
auth.post("/register", registerLimit, async (c) => {
  const input = parseOrThrow(registerSchema, await jsonBody(c));
  const result = await registerUser(c, input);
  await detachBrowserPush(c);
  writeSessionCookie(c, result.token, result.maxAge);
  return c.json({ user: result.user }, 201);
});
auth.post("/login", loginLimit, async (c) => {
  const input = parseOrThrow(loginSchema, await jsonBody(c));
  const result = await loginUser(c, input);
  await detachBrowserPush(c);
  writeSessionCookie(c, result.token, result.maxAge);
  return c.json({ user: result.user });
});
auth.post("/logout", async (c) => {
  const user = c.get("user");
  if (user) {
    await revokeSession(c, user.sessionId);
    await audit(c, { action: "user.logout", actorId: user.id, entityType: "user", entityId: user.id });
  }
  clearSessionCookie(c);
  return c.json({ ok: true });
});
auth.get("/session", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ user: null });
  const full = await loadSessionUser(c, user.id);
  return c.json({ user: full });
});
auth.get("/onboarding", requireAuth, async (c) => {
  const { id } = currentUser(c);
  const row = await c.env.DB.prepare("SELECT onboarding_state FROM users WHERE id=?").bind(id).first();
  return c.json({ pending: row?.onboarding_state === "pending", accountId: id }, 200, { "Cache-Control": "private, no-store" });
});
auth.post("/onboarding", requireAuth, async (c) => {
  const { id } = currentUser(c);
  const input = await c.req.json().catch(() => null);
  if (input?.outcome !== "completed" && input?.outcome !== "skipped") throw badRequest("Invalid onboarding outcome");
  if (input.accountId !== id) throw conflict("The active account has changed");
  await c.env.DB.prepare("UPDATE users SET onboarding_state=? WHERE id=? AND onboarding_state='pending'").bind(input.outcome, id).run();
  return c.body(null, 204, { "Cache-Control": "private, no-store" });
});
auth.get("/username-available", rateLimit({ bucket: "username", limit: 30, windowMs: 60 * 1e3 }), async (c) => {
  const { username } = parseOrThrow(checkUsernameSchema, { username: c.req.query("username") ?? "" });
  const taken = (await isUsernameTaken(c, username)) || /alix/i.test(username);
  return c.json({ username, available: !taken });
});
auth.post("/forgot-password", forgotLimit, async (c) => {
  const { email } = parseOrThrow(forgotPasswordSchema, await jsonBody(c));
  if (await isEmailTaken(c, email)) {
    const { token, hashPromise } = newOpaqueToken();
    const tokenHash = await hashPromise;
    const nowMs = Date.now();
    await db(c).insert(passwordResets).values({
      id: nextId(),
      userId: (await db(c).select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1))[0].id,
      tokenHash,
      createdAt: nowMs,
      expiresAt: nowMs + 60 * 60 * 1e3
    });
    await queueEmail(c, {
      to: email,
      subject: "Reset your ALIX password",
      template: "password_reset",
      body: `Use this link within one hour to reset your password:

${c.env.APP_ORIGIN}/reset-password?token=${token}

If you did not request this, ignore this email.`
    });
  }
  return c.json({ ok: true });
});
auth.post("/reset-password", forgotLimit, async (c) => {
  const input = parseOrThrow(resetPasswordSchema, await jsonBody(c));
  const tokenHash = await sha256Hex(input.token);
  const nowMs = Date.now();
  const rows = await db(c).select({ id: passwordResets.id, userId: passwordResets.userId }).from(passwordResets).where(and(eq(passwordResets.tokenHash, tokenHash), isNull(passwordResets.usedAt))).limit(1);
  const reset = rows[0];
  if (!reset) throw badRequest("This reset link is invalid or has already been used");
  const iterations = Number(c.env.PBKDF2_ITERATIONS ?? 21e4);
  const passwordHash = await hashPassword(input.password, iterations);
  await db(c).batch([
    db(c).update(users).set({ passwordHash, updatedAt: nowMs }).where(eq(users.id, reset.userId)),
    db(c).update(passwordResets).set({ usedAt: nowMs }).where(eq(passwordResets.id, reset.id)),
    db(c).update(sessions).set({ revokedAt: nowMs }).where(eq(sessions.userId, reset.userId))
  ]);
  await audit(c, { action: "user.password_reset", actorId: reset.userId, entityType: "user", entityId: reset.userId });
  return c.json({ ok: true });
});
auth.post("/change-password", requireAuth, async (c) => {
  const user = currentUser(c);
  const input = parseOrThrow(changePasswordSchema, await jsonBody(c));
  const rows = await db(c).select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id)).limit(1);
  const row = rows[0];
  if (!row) throw unauthorized();
  if (!await verifyPassword(input.currentPassword, row.passwordHash)) {
    throw badRequest("Your current password is incorrect", {
      currentPassword: "Your current password is incorrect"
    });
  }
  const iterations = Number(c.env.PBKDF2_ITERATIONS ?? 21e4);
  const passwordHash = await hashPassword(input.newPassword, iterations);
  await db(c).update(users).set({ passwordHash, updatedAt: Date.now() }).where(eq(users.id, user.id));
  await revokeAllOtherSessions(c, user.id, user.sessionId);
  await audit(c, { action: "user.password_change", actorId: user.id, entityType: "user", entityId: user.id });
  return c.json({ ok: true });
});
auth.post("/logout-other-devices", requireAuth, async (c) => {
  const user = currentUser(c);
  await revokeAllOtherSessions(c, user.id, user.sessionId);
  return c.json({ ok: true });
});
var auth_default = auth;

// src/services/access.ts
async function isBlocked(c, a, b) {
  if (a === b) return false;
  const rows = await db(c).select({ blockerId: blocks.blockerId }).from(blocks).where(
    or(
      and(eq(blocks.blockerId, a), eq(blocks.blockedId, b)),
      and(eq(blocks.blockerId, b), eq(blocks.blockedId, a))
    )
  ).limit(1);
  return rows.length > 0;
}
__name(isBlocked, "isBlocked");
async function isFollowing(c, followerId, followingId) {
  const rows = await db(c).select({ followerId: follows.followerId }).from(follows).where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId))).limit(1);
  return rows.length > 0;
}
__name(isFollowing, "isFollowing");
async function followStateFor(c, viewerId, targetId) {
  if (!viewerId) return "none";
  if (viewerId === targetId) return "self";
  if (await isBlocked(c, viewerId, targetId)) return "blocked";
  if (await isFollowing(c, viewerId, targetId)) return "following";
  const pending = await db(c).select({ id: followRequests.id }).from(followRequests).where(
    and(
      eq(followRequests.requesterId, viewerId),
      eq(followRequests.targetId, targetId),
      eq(followRequests.status, "pending")
    )
  ).limit(1);
  return pending.length > 0 ? "requested" : "none";
}
__name(followStateFor, "followStateFor");
async function canViewOwnerContent(c, viewerId, ownerId) {
  if (viewerId === ownerId) return true;
  if (viewerId && await isBlocked(c, viewerId, ownerId)) return false;
  const rows = await db(c).select({ isPrivate: users.isPrivate }).from(users).where(eq(users.id, ownerId)).limit(1);
  const owner = rows[0];
  if (!owner) return false;
  if (!owner.isPrivate) return true;
  if (!viewerId) return false;
  return isFollowing(c, viewerId, ownerId);
}
__name(canViewOwnerContent, "canViewOwnerContent");
async function visibleAuthorIds(c, viewerId) {
  const rows = await db(c).select({ id: follows.followingId }).from(follows).where(eq(follows.followerId, viewerId));
  return [viewerId, ...rows.map((r) => r.id)];
}
__name(visibleAuthorIds, "visibleAuthorIds");
async function excludeBlocked(c, viewerId, authorIds) {
  if (!viewerId || authorIds.length === 0) return /* @__PURE__ */ new Set();
  const rows = await db(c).select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId }).from(blocks).where(or(eq(blocks.blockerId, viewerId), eq(blocks.blockedId, viewerId)));
  const blocked = /* @__PURE__ */ new Set();
  for (const row of rows) {
    blocked.add(row.blockerId === viewerId ? row.blockedId : row.blockerId);
  }
  return blocked;
}
__name(excludeBlocked, "excludeBlocked");

// src/routes/media.ts
var mediaRoutes = new Hono3();
mediaRoutes.use("*", optionalAuth);
mediaRoutes.get("/:id{[0-9A-Z]{26}}", async (c) => {
  const id2 = c.req.param("id");
  const viewer = c.get("user");
  const variant = c.req.query("variant");
  const rows = await db(c).select().from(media).where(eq(media.id, id2)).limit(1);
  const row = rows[0];
  if (!row || row.status !== "ready") throw notFound("Media not found");
  const groupPhoto = row.r2Key.startsWith("groups/");
  if (groupPhoto && (!viewer || !await c.env.DB.prepare("SELECT 1 FROM conversations g WHERE g.is_group=1 AND g.id=?1 AND g.avatar_url=?3 AND (EXISTS(SELECT 1 FROM conversation_participants p WHERE p.conversation_id=g.id AND p.user_id=?2) OR EXISTS(SELECT 1 FROM group_requests r WHERE r.conversation_id=g.id AND r.user_id=?2 AND r.invited_by IS NOT NULL))").bind(row.r2Key.split("/")[1],viewer.id,"/media/"+id2+"?variant=avatar").first())) throw notFound("Media not found");
  const isOwner = viewer?.id === row.ownerId;
  const isAvatar = row.purpose === "avatar";
  const circlePost = c.req.query("circlePost");
  const publicCircleAvatar = circlePost && variant === "avatar" && /^[0-9A-Z]{26}$/.test(circlePost) &&
    (await db(c).select({ id: posts.id }).from(posts)
      .innerJoin(users, eq(users.id, posts.userId))
      .where(and(eq(posts.id, circlePost), eq(posts.visibility, "public"), eq(posts.isArchived, false), publishedContent(posts),
        postAudienceCondition(viewer?.id ?? null),
        sql`EXISTS (SELECT 1 FROM circle_groups g WHERE g.id = posts.public_circle_id AND g.avatar_media_id = ${id2} AND g.deleted_at IS NULL)`))
      .limit(1)).length > 0;
  if (circlePost && !publicCircleAvatar) throw notFound("Media not found");
  const circleAllowed = publicCircleAvatar || !isAvatar && viewer && await c.env.DB.prepare(`
    SELECT 1 WHERE EXISTS (
      SELECT 1 FROM circle_groups g WHERE g.avatar_media_id = ?1 AND g.deleted_at IS NULL AND (
        EXISTS (SELECT 1 FROM circle_members cm WHERE cm.circle_id = g.id AND cm.user_id = ?2)
        OR EXISTS (SELECT 1 FROM circle_invitations ci WHERE ci.circle_id = g.id AND ci.invitee_id = ?2 AND ci.status = 'pending')
      )
    ) OR EXISTS (
      SELECT 1 FROM post_media pm JOIN posts p ON p.id = pm.post_id JOIN circle_groups g ON g.id = p.circle_id
      JOIN circle_members cm ON cm.circle_id = g.id AND cm.user_id = ?2
      WHERE pm.media_id = ?1 AND p.deleted_at IS NULL AND NOT EXISTS(SELECT 1 FROM moderation_cases mc WHERE mc.kind='post' AND mc.target_id=p.id AND mc.state IN ('UNDER_REVIEW','REMOVED')) AND p.is_archived = 0 AND g.deleted_at IS NULL
    ) OR EXISTS(SELECT 1 FROM stories s JOIN circle_members cm ON cm.circle_id=s.circle_id JOIN circle_groups cg ON cg.id=s.circle_id WHERE cg.deleted_at IS NULL AND cm.user_id=?2 AND s.deleted_at IS NULL AND s.expires_at>?3 AND (s.media_id=?1 OR EXISTS(SELECT 1 FROM story_assets sa WHERE sa.media_id=?1 AND sa.story_id=s.id)) AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker_id=?2 AND blocked_id=s.user_id) OR (blocked_id=?2 AND blocker_id=s.user_id)))
    OR EXISTS(SELECT 1 FROM stories s JOIN conversation_participants p ON p.conversation_id=s.group_id
      JOIN conversations g ON g.id=s.group_id AND g.is_group=1
      WHERE p.user_id=?2 AND s.deleted_at IS NULL AND s.expires_at>?3
      AND (s.media_id=?1 OR EXISTS(SELECT 1 FROM story_assets sa WHERE sa.media_id=?1 AND sa.story_id=s.id))
      AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker_id=?2 AND blocked_id=s.user_id) OR (blocked_id=?2 AND blocker_id=s.user_id)))`).bind(id2, viewer.id, Date.now()).first();
  if (!isOwner && !isAvatar && !circleAllowed) {
    if (row.purpose === "message") throw notFound("Media not found");
    const allowed = await canViewOwnerContent(c, viewer?.id ?? null, row.ownerId);
    if (!allowed) throw notFound("Media not found");
  }
  if (!isOwner && !isAvatar && !circleAllowed) {
    const attached = await db(c).select({ postId: posts.id }).from(postMedia).innerJoin(posts, eq(posts.id, postMedia.postId)).innerJoin(users, eq(users.id, posts.userId)).where(and(eq(postMedia.mediaId, id2), publishedContent(posts), eq(posts.isArchived, false), postAudienceCondition(viewer?.id ?? null))).limit(1);
    const other = await c.env.DB.prepare(`SELECT EXISTS(SELECT 1 FROM reels WHERE media_id = ?1 AND deleted_at IS NULL AND NOT EXISTS(SELECT 1 FROM moderation_cases mc WHERE mc.kind='reel' AND mc.target_id=reels.id AND mc.state IN ('UNDER_REVIEW','REMOVED'))) OR EXISTS(
      SELECT 1 FROM stories s WHERE s.deleted_at IS NULL AND s.expires_at > ?2
      AND (s.media_id = ?1 OR s.id IN (SELECT story_id FROM story_assets WHERE media_id = ?1))
      AND (s.audience = 'default' OR (s.audience = 'followers' AND EXISTS(
        SELECT 1 FROM follows f WHERE f.follower_id = ?3 AND f.following_id = s.user_id)))
    ) AS visible`).bind(id2, Date.now(), viewer?.id ?? null).first();
    if (!attached[0] && !other?.visible) throw notFound("Media not found");
  }
  const key = variant === "thumb" && row.thumbKey ? row.thumbKey : row.r2Key;
  const requestedRange = c.req.header("range") || "";
  const useRange = !c.req.header("if-range") && /^bytes=(?:\d+-\d*|-\d+)$/i.test(requestedRange);
  let object;
  try {
    object = await c.env.MEDIA.get(key, useRange ? { range: c.req.raw.headers } : void 0);
  } catch (error) {
    if (!useRange || !String(error?.message || "").endsWith("(10039)")) throw error;
    const metadata = await c.env.MEDIA.head(key);
    if (!metadata) throw notFound("Media not found");
    return new Response(null, { status: 416, headers: {
      "Content-Range": `bytes */${metadata.size}`,
      "Cache-Control": isAvatar && !groupPhoto && !circlePost ? "public, max-age=604800" : "private, no-store"
    } });
  }
  if (!object) throw notFound("Media not found");
  const rangeParts = useRange && /^bytes=(?:(\d+)-(\d*)|-(\d+))$/i.exec(requestedRange);
  if (rangeParts && ((rangeParts[1] && (Number(rangeParts[1]) >= object.size ||
      (rangeParts[2] && Number(rangeParts[2]) < Number(rangeParts[1])))) ||
      (rangeParts[3] && Number(rangeParts[3]) === 0))) {
    if (object.body) object.body.cancel().catch(() => {});
    return new Response(null, { status: 416, headers: {
      "Content-Range": `bytes */${object.size}`,
      "Cache-Control": isAvatar && !groupPhoto && !circlePost ? "public, max-age=604800" : "private, no-store"
    } });
  }
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set(
    "Cache-Control",
    isAvatar && !groupPhoto && !circlePost ? "public, max-age=604800" : "private, no-store"
  );
  headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Accept-Ranges", "bytes");
  const range = useRange && object.range;
  if (range && Number.isInteger(range.offset) && Number.isInteger(range.length)) {
    headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`);
    headers.set("Content-Length", String(range.length));
    return new Response(object.body, { status: 206, headers });
  }
  return new Response(object.body, { headers });
});
var media_default = mediaRoutes;

// src/services/notifications.ts
var PREF_FIELD = {
  like: "notifyLikes",
  comment: "notifyComments",
  comment_like: "notifyLikes",
  follow: "notifyFollows",
  follow_request: "notifyFollows",
  follow_accepted: "notifyFollows",
  message: "notifyMessages",
  message_reaction: "notifyMessages",
  mention: "notifyComments",
  story_reaction: "notifyStoryReactions",
  missed_call: "notifyMessages"
};
async function notify(c, input) {
  try {
    if (input.actorId && input.actorId === input.userId) return;
    const prefField = ["circle","group_invitation"].includes(input.type)?"notifyMessages":PREF_FIELD[input.type];
    if (prefField) {
      const prefs = await db(c).select().from(notificationPreferences).where(eq(notificationPreferences.userId, input.userId)).limit(1);
      const row = prefs[0];
      if (row && row[prefField] === false) return;
    }
    const [inserted] = await db(c).insert(notifications).values({
      id: nextId(),
      userId: input.userId,
      actorId: input.actorId,
      type: input.type,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      preview: input.preview?.slice(0, 140) ?? null,
      dedupeKey: input.dedupeKey ?? null,
      createdAt: Date.now()
    }).onConflictDoNothing().returning({ id: notifications.id });
    if (inserted) {
      const publish = Promise.all([
        alixPublish(c.env, [input.userId], { type: "notification", notificationId: inserted.id }),
        // Chat messages already get a push through the message delivery path.
        (input.type === "system" || (["message", "story_reaction"].includes(input.type) && input.entityType === "conversation")) ? null :
          sendWebPush(c.env, [input.userId], { kind: "notification", id: inserted.id,
            category: input.type === "like" && input.entityType === "story" ? "story_reaction" : input.type },
            input.type === "message_reaction" ? input.entityId : null)
      ]);
      if (c.executionCtx?.waitUntil) c.executionCtx.waitUntil(publish);
      else await publish;
    }
  } catch (err) {
    console.error("notify_failed", input.type, err);
  }
}
__name(notify, "notify");
async function removeNotification(c, userId, dedupeKey) {
  try {
    await db(c).delete(notifications).where(and(eq(notifications.userId, userId), eq(notifications.dedupeKey, dedupeKey)));
  } catch {
  }
}
__name(removeNotification, "removeNotification");

function mentionNames(text) {
  return [...new Set([...String(text || "").matchAll(/(?:^|[^a-z0-9_@.])@([a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?)(?![a-z0-9_]|\.[a-z0-9_.])/gi)]
    .map(match => match[1].toLowerCase()))].slice(0, 12);
}
async function notifyMentions(c, actorId, ownerId, entityType, entityId, text, visibility = "public", commentId = null) {
  const names = mentionNames(text).slice(0, 5);
  if (!names.length || visibility === "private") return;
  try {
    const recipients = await db(c).select({ id: users.id }).from(users).where(and(
      inArray(users.username, names), eq(users.status, "active"),
      sql`${users.id} <> ${actorId}`,
      sql`NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ${users.id} AND b.blocked_id IN (${actorId}, ${ownerId})) OR (b.blocked_id = ${users.id} AND b.blocker_id IN (${actorId}, ${ownerId})))`,
      sql`(${users.id} = ${ownerId} OR ((${visibility} = 'public' AND EXISTS (SELECT 1 FROM users owner WHERE owner.id = ${ownerId} AND owner.is_private = 0)) OR EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ${users.id} AND f.following_id = ${ownerId})))`
    ));
    await Promise.all(recipients.map(({ id }) => notify(c, {
      userId: id, actorId, type: "mention", entityType, entityId, preview: text,
      dedupeKey: `mention:${entityType}:${commentId || ""}:${entityId}:${id}`
    })));
  } catch {
    console.error("mention_notification_failed");
  }
}

// src/services/posts.ts
function authorFrom(row) {
  return {
    id: row.authorId,
    username: row.username,
    fullName: row.fullName,
    avatarUrl: row.avatarMediaId ? `/media/${row.avatarMediaId}?variant=avatar` : null,
    isVerified: Boolean(row.isVerified),
    badgeColor: row.verificationColor ?? "blue"
  };
}
__name(authorFrom, "authorFrom");
var postColumns = {
  id: posts.id,
  caption: posts.caption,
  location: posts.location,
  textBg: posts.textBg,
  textColor: posts.textColor,
  visibility: posts.visibility,
  publicCircle: sql`(SELECT json_object('id', id, 'name', name, 'avatarUrl', CASE WHEN avatar_media_id IS NOT NULL THEN '/media/' || avatar_media_id || '?variant=avatar&circlePost=' || posts.id END, 'isVerified', is_verified) FROM circle_groups WHERE id=posts.public_circle_id AND deleted_at IS NULL)`,
  memberCircle: sql`(SELECT json_object('id', id, 'name', name, 'avatarUrl', CASE WHEN avatar_media_id IS NOT NULL THEN '/media/' || avatar_media_id || '?variant=avatar' END, 'isVerified', is_verified) FROM circle_groups WHERE id=posts.circle_id AND deleted_at IS NULL)`,
  musicId: posts.musicId,
  likeCount: posts.likeCount,
  viewCount: sql`(SELECT COUNT(*) FROM post_views pv WHERE pv.post_id = ${posts.id})`,
  commentCount: posts.commentCount,
  createdAt: posts.createdAt,
  authorId: posts.userId,
  username: users.username,
  fullName: users.fullName,
  avatarMediaId: userProfiles.avatarMediaId,
  isVerified: users.isVerified,
  verificationColor: users.verificationColor
};
async function hydratePosts(c, rows, viewerId) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const conn = db(c);
  const mediaQuery = conn.select({
    postId: postMedia.postId,
    position: postMedia.position,
    altText: postMedia.altText,
    id: media.id,
    kind: media.kind,
    width: media.width,
    height: media.height,
    durationMs: media.durationMs,
    blurhash: media.blurhash,
    thumbKey: media.thumbKey
  }).from(postMedia).innerJoin(media, eq(media.id, postMedia.mediaId)).where(inArray(postMedia.postId, ids)).orderBy(postMedia.postId, postMedia.position);
  const collaboratorQuery = conn.select({
    postId: postCollaborators.postId,
    userId: users.id,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(postCollaborators).innerJoin(users, eq(users.id, postCollaborators.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(inArray(postCollaborators.postId, ids), eq(postCollaborators.status, "accepted")));
  const countQuery = conn.select({ postId: reposts.postId, n: sql`count(*)` }).from(reposts).where(inArray(reposts.postId, ids)).groupBy(reposts.postId);
  const queries = [mediaQuery, collaboratorQuery, countQuery];
  if (viewerId) queries.push(
    conn.select({ postId: postLikes.postId }).from(postLikes).where(and(eq(postLikes.userId, viewerId), inArray(postLikes.postId, ids))),
    conn.select({ postId: savedPosts.postId }).from(savedPosts).where(and(eq(savedPosts.userId, viewerId), inArray(savedPosts.postId, ids))),
    conn.select({ postId: reposts.postId }).from(reposts).where(and(eq(reposts.userId, viewerId), inArray(reposts.postId, ids)))
  );
  const [mediaRows, collaboratorRows, countRows, likedRows = [], savedRows = [], repostRows = []] = await conn.batch(queries);
  const mediaByPost = /* @__PURE__ */ new Map();
  for (const m of mediaRows) {
    const list = mediaByPost.get(m.postId) ?? [];
    list.push({
      id: m.id,
      kind: m.kind,
      url: mediaUrl(m.id),
      thumbUrl: thumbUrl(m.id),
      hasThumbnail: m.kind === "image" || !!m.thumbKey,
      width: m.width,
      height: m.height,
      durationMs: m.durationMs,
      altText: m.altText,
      blurhash: m.blurhash
    });
    mediaByPost.set(m.postId, list);
  }
  const collaboratorsByPost = /* @__PURE__ */ new Map();
  for (const row of collaboratorRows) {
    const list = collaboratorsByPost.get(row.postId) ?? [];
    list.push(authorFrom({ ...row, authorId: row.userId }));
    collaboratorsByPost.set(row.postId, list);
  }
  const liked = new Set(likedRows.map(row => row.postId));
  const saved = new Set(savedRows.map(row => row.postId));
  const reposted = new Set(repostRows.map(row => row.postId));
  const repostCounts = new Map(countRows.map(row => [row.postId, Number(row.n || 0)]));
  return rows.map((row) => ({
    id: row.id,
    author: authorFrom(row),
    caption: row.caption,
    location: row.location,
    textBg: row.textBg ?? null,
    textColor: row.textColor ?? null,
    visibility: row.visibility,
    publicCircle: row.visibility === "public" && row.publicCircle ? JSON.parse(row.publicCircle) : null,
    memberCircle: viewerId && row.memberCircle ? JSON.parse(row.memberCircle) : null,
    media: mediaByPost.get(row.id) ?? [],
    music: musicTrackById(row.musicId),
    likeCount: row.likeCount,
    viewCount: Number(row.viewCount || 0),
    commentCount: row.commentCount,
    likedByMe: liked.has(row.id),
    savedByMe: saved.has(row.id),
    repostedByMe: reposted.has(row.id),
    repostCount: repostCounts.get(row.id) || 0,
    collaborators: collaboratorsByPost.get(row.id) ?? [],
    createdAt: new Date(row.createdAt).toISOString()
  }));
}
__name(hydratePosts, "hydratePosts");
function publishedContent(table) {
  const kind = table === posts ? "post" : "reel";
  return and(isNull(table.deletedAt), sql`NOT EXISTS (SELECT 1 FROM moderation_cases mc
    WHERE mc.kind=${kind} AND mc.target_id=${table.id} AND mc.state IN ('UNDER_REVIEW','REMOVED'))`);
}
function circlePostAccess(viewerId) {
  return sql`EXISTS (SELECT 1 FROM circle_members cm JOIN circle_groups cg ON cg.id = cm.circle_id
    WHERE cm.circle_id = posts.circle_id AND cm.user_id = ${viewerId} AND cg.deleted_at IS NULL)`;
}
function postAudienceCondition(viewerId, includeCircle = false) {
  const ordinary = sql`posts.circle_id IS NULL AND (${posts.userId} = ${viewerId} OR (
    NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ${viewerId} AND b.blocked_id = ${posts.userId}) OR (b.blocker_id = ${posts.userId} AND b.blocked_id = ${viewerId}))
    AND (${users.isPrivate} = 0 OR EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ${viewerId} AND f.following_id = ${posts.userId}))
    AND (${posts.visibility} = 'public' OR (${posts.visibility} = 'followers' AND EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ${viewerId} AND f.following_id = ${posts.userId})))
  ))`;
  return includeCircle ? sql`((${ordinary}) OR ${circlePostAccess(viewerId)})` : sql`(${ordinary})`;
}
async function listPosts(c, viewerId, options) {
  const cursor = decodeCursor(options.cursor);
  const conn = db(c);
  const conditions = [publishedContent(posts), postAudienceCondition(viewerId)];
  if (!options.includeArchived) conditions.push(eq(posts.isArchived, false));
  if (options.authorId) conditions.push(eq(posts.userId, options.authorId));
  if (options.authorIds) {
    conditions.push(options.authorIds.length ? inArray(posts.userId, options.authorIds) : sql`1 = 0`);
  }
  if (cursor) {
    conditions.push(
      or(lt(posts.createdAt, cursor.createdAt), and(eq(posts.createdAt, cursor.createdAt), lt(posts.id, cursor.id)))
    );
  }
  const rows = await conn.select(postColumns).from(posts).innerJoin(users, eq(users.id, posts.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(...conditions)).orderBy(desc(posts.createdAt), desc(posts.id)).limit(options.limit + 1);
  const page = rows.slice(0, options.limit);
  const last = page[page.length - 1];
  const nextCursor = rows.length > options.limit && last ? encodeCursor(last.createdAt, last.id) : null;
  return { items: await hydratePosts(c, page, viewerId), nextCursor };
}
__name(listPosts, "listPosts");
async function getPost(c, postId, viewerId) {
  const rows = await db(c).select({ ...postColumns, visibility: sql`CASE WHEN posts.circle_id IS NOT NULL THEN 'private' ELSE ${posts.visibility} END` }).from(posts).innerJoin(users, eq(users.id, posts.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(eq(posts.id, postId), publishedContent(posts), postAudienceCondition(viewerId, true))).limit(1);
  const row = rows[0];
  if (!row) return null;
  const [post] = await hydratePosts(c, [row], viewerId);
  return post ?? null;
}
__name(getPost, "getPost");
async function listRecommendedPosts(c, viewerId, cursor, limit) {
  const conn = db(c);
  const cur = decodeCursor(cursor);
  const conditions = [
    publishedContent(posts),
    eq(posts.isArchived, false),
    postAudienceCondition(viewerId),
    sql`${posts.userId} <> ${viewerId}`,
    sql`${posts.userId} NOT IN (SELECT following_id FROM follows WHERE follower_id = ${viewerId})`,
    sql`${posts.userId} NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id = ${viewerId})`,
    sql`${posts.userId} NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = ${viewerId})`
  ];
  if (cur) {
    conditions.push(
      or(lt(posts.createdAt, cur.createdAt), and(eq(posts.createdAt, cur.createdAt), lt(posts.id, cur.id)))
    );
  }
  const score = sql`(${posts.likeCount} * 2 + ${posts.commentCount} * 3 - ((${Date.now()} - ${posts.createdAt}) / 3600000.0))`;
  const rows = await conn.select({ ...postColumns, score }).from(posts).innerJoin(users, eq(users.id, posts.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(...conditions)).orderBy(desc(score), desc(posts.createdAt)).limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return {
    items: await hydratePosts(c, page, viewerId),
    nextCursor: rows.length > limit && last ? encodeCursor(last.createdAt, last.id) : null
  };
}
__name(listRecommendedPosts, "listRecommendedPosts");
async function listAllPosts(c, viewerId, cursor, limit) {
  const visible = await visibleAuthorIds(c, viewerId);
  const publicAuthors = await db(c).select({ id: users.id }).from(users).where(eq(users.isPrivate, false));
  const candidateIds = [.../* @__PURE__ */ new Set([...visible, ...publicAuthors.map((row) => row.id)])];
  const blocked = await excludeBlocked(c, viewerId, candidateIds);
  const authorIds = candidateIds.filter((id2) => !blocked.has(id2));
  if (authorIds.length === 0) return { items: [], nextCursor: null };
  return listPosts(c, viewerId, { authorIds, cursor, limit });
}
__name(listAllPosts, "listAllPosts");

// A separate mode preserves the existing chronological and recommendation APIs.
// The cursor uses the same order as the query, including both tie breakers.
function encodeHomeCursor(row) {
  return btoa(JSON.stringify([row.createdAt, row.likeCount, Number(row.viewCount || 0), row.id])).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeHomeCursor(raw) {
  if (!raw) return null;
  try {
    const text = raw.replace(/-/g, "+").replace(/_/g, "/");
    const values = JSON.parse(atob(text + "=".repeat((4 - text.length % 4) % 4)));
    if (!Array.isArray(values) || values.length !== 4 || !Number.isFinite(values[0]) ||
        !Number.isFinite(values[1]) || !Number.isFinite(values[2]) || typeof values[3] !== "string") return null;
    return { createdAt: values[0], likes: values[1], views: values[2], id: values[3] };
  } catch { return null; }
}
async function listHomePosts(c, viewerId, cursor, limit, followingOnly = false) {
  const viewCount = sql`(SELECT COUNT(*) FROM post_views pv WHERE pv.post_id = ${posts.id})`;
  const conditions = [publishedContent(posts), eq(posts.isArchived, false), postAudienceCondition(viewerId)];
  if (followingOnly) conditions.push(sql`(${posts.userId} = ${viewerId} OR EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ${viewerId} AND f.following_id = ${posts.userId}))`);
  const cur = decodeHomeCursor(cursor);
  if (cur) conditions.push(or(
    lt(posts.createdAt, cur.createdAt),
    and(eq(posts.createdAt, cur.createdAt), or(
      lt(posts.likeCount, cur.likes),
      and(eq(posts.likeCount, cur.likes), or(
        sql`${viewCount} < ${cur.views}`,
        and(sql`${viewCount} = ${cur.views}`, lt(posts.id, cur.id))
      ))
    ))
  ));
  const rows = await db(c).select(postColumns).from(posts).innerJoin(users, eq(users.id, posts.userId))
    .leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(...conditions))
    .orderBy(desc(posts.createdAt), desc(posts.likeCount), desc(viewCount), desc(posts.id)).limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return { items: await hydratePosts(c, page, viewerId), nextCursor: rows.length > limit && last ? encodeHomeCursor(last) : null };
}

// Pick a random existing row, then walk both sides of that row with a
// stable keyset cursor. Every eligible item can lead without a per-page shuffle.
const DELIVERY_COOLDOWN = 12 * 3600000;
const DELIVERY_RETENTION = 14 * 86400000;
function freshCondition(viewerId, kind, idColumn, viewed, tier, cutoff, version) {
  const recent = sql`EXISTS (SELECT 1 FROM feed_deliveries fd WHERE fd.user_id = ${viewerId} AND fd.kind = ${kind}
    AND fd.content_id = ${idColumn} AND fd.delivered_at >= ${cutoff - DELIVERY_COOLDOWN} AND fd.delivered_at < ${cutoff})`;
  if (version === 2) return tier === 0 ? sql`(NOT ${viewed} AND NOT ${recent})` : tier === 1 ? sql`(NOT ${viewed} AND ${recent})` : viewed;
  return tier ? sql`(${viewed} OR ${recent})` : sql`(NOT ${viewed} AND NOT ${recent})`;
}
async function recordFeedDelivery(c, viewerId, kind, items, result, initial) {
  if (!result.fresh || !items.length) return;
  const raw = c.env.DB;
  const batch = [];
  for (let i = 0; i < items.length; i += 20) {
    const chunk = items.slice(i, i + 20);
    batch.push(raw.prepare("INSERT OR IGNORE INTO feed_deliveries (user_id,kind,content_id,delivered_at) VALUES " +
      chunk.map(() => "(?,?,?,?)").join(",")).bind(...chunk.flatMap(item => [viewerId, kind, item.id, result.cutoff])));
  }
  if (initial) batch.push(raw.prepare("DELETE FROM feed_deliveries WHERE user_id = ? AND kind = ? AND delivered_at < ?")
    .bind(viewerId, kind, result.cutoff - DELIVERY_RETENTION));
  await raw.batch(batch);
}
function decodeRotatingCursor(raw) {
  if (!raw) return null;
  try {
    const text = raw.replace(/-/g, "+").replace(/_/g, "/");
    const v = JSON.parse(atob(text + "=".repeat((4 - text.length % 4) % 4)));
    if (!Array.isArray(v) || (v.length !== 7 && !(v.length === 8 && [1, 2].includes(v[7]))) ||
      !(v[0] === null || Number.isSafeInteger(v[0])) || !(v[1] === null || typeof v[1] === "string") || (v[0] === null) !== (v[1] === null) ||
      !(v[2] === null || Number.isSafeInteger(v[2])) || !(v[3] === null || typeof v[3] === "string") || (v[2] === null) !== (v[3] === null) ||
      ![0, 1].includes(v[4]) || ![0, 1, ...(v[7] === 2 ? [2] : [])].includes(v[5]) || !Number.isSafeInteger(v[6]) ||
      (v[0] === null && (v[2] !== null || v[4] !== 0 || v[5] === 0))) throw new Error();
    return { anchor: v[0] === null ? null : { createdAt: v[0], id: v[1] }, last: v[2] === null ? null : { createdAt: v[2], id: v[3] }, phase: v[4], tier: v[5], cutoff: v[6], fresh: v[7] || false };
  } catch { throw badRequest("Invalid feed cursor"); }
}
function encodeRotatingCursor(anchor, last, phase, tier, cutoff, fresh) {
  return btoa(JSON.stringify([anchor?.createdAt ?? null, anchor?.id ?? null, last?.createdAt ?? null, last?.id ?? null, phase, tier, cutoff, ...(fresh ? [fresh === 2 ? 2 : 1] : [])])).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function rotatingPage({ conditions, dateColumn, idColumn, rows, count, seenAt, cursor, previous, limit, fresh, explore, anchors }) {
  let state = decodeRotatingCursor(cursor);
  if (!state) state = { anchor: null, last: null, phase: 0, tier: 0, cutoff: Date.now(), fresh };
  if (state.cutoff > Date.now()) throw badRequest("Invalid feed cursor");
  if (state.fresh) conditions = [...conditions, lte(dateColumn, state.cutoff)];
  const inTier = (tier) => seenAt(tier, state.cutoff, state.fresh);
  const maxTier = state.fresh === 2 ? 2 : 1;
  let tierConditions = [...conditions, inTier(state.tier)];
  if (!state.anchor) {
    const recent = typeof previous === "string" ? [...new Set(previous.split(",").filter((id) => /^[A-Za-z0-9-]{1,64}$/.test(id)))].slice(0, 40) : [];
    async function choose() {
      let choices = recent.length ? [...tierConditions, notInArray(idColumn, recent)] : tierConditions;
      if (state.fresh && anchors) {
        const select = async (where) => {
          if (!cursor && state.tier === 0 && explore && Math.random() < .35) {
            const discovery = await anchors([...where, explore], Math.min(limit, 12), 0);
            if (discovery.length) return discovery[Math.floor(Math.random() * discovery.length)];
          }
          const [candidate] = await anchors(where, 1);
          return candidate;
        };
        return await select(choices) || (recent.length ? select(tierConditions) : null);
      }
      let total = await count(choices);
      if (!total && recent.length) { choices = tierConditions; total = await count(choices); }
      if (!total) return null;
      const [candidate] = await rows(choices, 1, Math.floor(Math.random() * total));
      return candidate;
    }
    let anchor = await choose();
    while (!anchor && state.tier < maxTier) {
      state.tier++;
      tierConditions = [...conditions, inTier(state.tier)];
      anchor = await choose();
    }
    if (!anchor) return { rows: [], nextCursor: null, tier: state.tier, nextHasUnseen: false };
    state.anchor = { createdAt: anchor.createdAt, id: anchor.id };
  }
  const older = (v) => or(lt(dateColumn, v.createdAt), and(eq(dateColumn, v.createdAt), lt(idColumn, v.id)));
  const newer = (v) => or(gt(dateColumn, v.createdAt), and(eq(dateColumn, v.createdAt), gt(idColumn, v.id)));
  const range = state.phase ? newer(state.anchor) : or(eq(idColumn, state.anchor.id), older(state.anchor));
  const first = await rows([...tierConditions, range, ...(state.last ? [older(state.last)] : [])], limit + 1, 0);
  const all = first.map((row) => ({ row, phase: state.phase }));
  if (state.phase === 0 && all.length <= limit) {
    const wrapped = await rows([...tierConditions, newer(state.anchor)], limit + 1 - all.length, 0);
    all.push(...wrapped.map((row) => ({ row, phase: 1 })));
  }
  const page = all.slice(0, limit), last = page[page.length - 1];
  const hasMore = all.length > limit && !!last;
  let nextCursor = hasMore ? encodeRotatingCursor(state.anchor, last.row, last.phase, state.tier, state.cutoff, state.fresh) : null;
  let nextTier = null;
  if (!nextCursor) {
    for (let tier = state.tier + 1; tier <= maxTier; tier++) {
      if (await count([...conditions, inTier(tier)])) {
        nextTier = tier;
        nextCursor = encodeRotatingCursor(null, null, 0, tier, state.cutoff, state.fresh);
        break;
      }
    }
  }
  const unseenTier = state.tier === 0 || (state.fresh === 2 && state.tier === 1);
  return { rows: page.map((entry) => entry.row), nextCursor, tier: state.tier, fresh: state.fresh, cutoff: state.cutoff, nextHasUnseen: !!hasMore && unseenTier || state.fresh === 2 && nextTier === 1 };
}
// Rank only the cursor's current eligible window. Pagination continues to use
// the existing unseen/seen cursor, independent of mutable engagement scores.
function discoveryTags(caption) {
  return [...new Set((String(caption || "").match(/#[\p{L}\p{N}_]{2,32}/gu) || []).slice(0, 8).map(tag => tag.toLowerCase()))];
}
async function rankDiscovery(c, viewerId, kind, items, previous, fresh) {
  if (!items.length) return items;
  const raw = c.env.DB;
  const content = kind === "reel" ? "reels" : "posts";
  const column = kind + "_id";
  const signals = kind === "reel"
    ? [["reel_likes", "created_at", 2], ["saved_reels", "created_at", 4], ["reel_comments", "created_at", 3], ["reel_views", "viewed_at", .35]]
    : [["post_likes", "created_at", 2], ["saved_posts", "created_at", 4], ["comments", "created_at", 3], ["reposts", "created_at", 3], ["post_views", "viewed_at", .35]];
  const samples = signals.map(([table, time]) => raw.prepare(
    `SELECT p.user_id AS creator, p.caption FROM (SELECT ${column} FROM ${table} WHERE user_id = ? ORDER BY ${time} DESC LIMIT 32) recent JOIN ${content} p ON p.id = recent.${column} WHERE p.deleted_at IS NULL`
  ).bind(viewerId));
  if (kind === "reel") samples.push(raw.prepare(
    "SELECT r.user_id AS creator, r.caption, f.watched_percent AS watched FROM (SELECT content_id, watched_percent FROM discovery_feedback WHERE user_id = ? AND kind = 'reel' AND watched_ms > 0 ORDER BY updated_at DESC LIMIT 32) f JOIN reels r ON r.id = f.content_id WHERE r.deleted_at IS NULL"
  ).bind(viewerId));
  const creators = [...new Set(items.map(item => item.author.id))].slice(0, 50);
  const marks = creators.map(() => "?").join(",");
  const ids = items.map(item => item.id);
  const itemMarks = ids.map(() => "?").join(",");
  const results = await raw.batch([
    ...samples,
    raw.prepare(`SELECT following_id AS creator FROM follows WHERE follower_id = ? AND following_id IN (${marks})`).bind(viewerId, ...creators),
    raw.prepare(`SELECT profile_user_id AS creator, count(*) AS visits FROM profile_visits WHERE visitor_id = ? AND profile_user_id IN (${marks}) AND visited_at >= ? GROUP BY profile_user_id`).bind(viewerId, ...creators, Date.now() - 30 * 86400000),
    ...(fresh ? [
      raw.prepare(`SELECT content_id, count(DISTINCT user_id) AS exposed FROM feed_deliveries WHERE kind = ? AND content_id IN (${itemMarks}) AND delivered_at >= ? GROUP BY content_id`)
        .bind(kind, ...ids, Date.now() - DELIVERY_RETENTION),
      ...(kind === "reel" ? [raw.prepare(`SELECT content_id, count(*) AS watches, sum(CASE WHEN watched_percent >= 70 THEN 1 ELSE 0 END) AS completed FROM discovery_feedback WHERE kind = 'reel' AND content_id IN (${itemMarks}) AND updated_at >= ? AND watched_ms > 0 GROUP BY content_id`)
        .bind(...ids, Date.now() - DELIVERY_RETENTION)] : [])
    ] : [])
  ]);
  const exposure = new Map((results[samples.length + 2]?.results || []).map(row => [row.content_id, row.exposed]));
  const watches = new Map((results[samples.length + 3]?.results || []).map(row => [row.content_id, row]));
  const interest = new Map(), affinity = new Map(), followsSet = new Set();
  const add = (map, key, value, cap) => map.set(key, Math.min(cap, (map.get(key) || 0) + value));
  results.forEach(({ results: rows }, i) => {
    for (const row of rows || []) {
      if (i === samples.length) { followsSet.add(row.creator); continue; }
      if (i === samples.length + 1) { add(affinity, row.creator, Math.min(3, row.visits * .5), 12); continue; }
      if (i > samples.length + 1) continue;
      const weight = signals[i]?.[2] ?? Math.min(2, Math.max(0, (row.watched - 15) / 40));
      add(affinity, row.creator, weight, 12);
      for (const tag of discoveryTags(row.caption)) add(interest, tag, weight * .55, 7);
    }
  });
  const recent = new Set(String(previous || "").slice(0, 3000).split(","));
  const now = Date.now();
  const queue = items.map((item, i) => {
    const author = item.author.id;
    const tags = discoveryTags(item.caption);
    const ageHours = Math.max(0, (now - Date.parse(item.createdAt)) / 3600000);
    const population = Math.max(item.viewCount || 0, exposure.get(item.id) || 0);
    const engagements = Math.max(0, (item.likeCount || 0) + 2 * (item.commentCount || 0));
    const watch = watches.get(item.id);
    const engagement = fresh
      ? Math.min(3, 8 * (engagements + 1) / (population + 16)) + (watch ? 3 * (watch.completed + 2) / (watch.watches + 6) : 1)
      : Math.min(4, Math.log1p(engagements) * .85);
    const explore = fresh && author !== viewerId && !followsSet.has(author) && !item.repostedBy &&
      population < 30 && (kind === "reel" || item.media?.some(m => m.kind === "video"));
    return { item, i, author, tags, explore, score:
      (followsSet.has(author) ? 5 : 0) + (affinity.get(author) || 0) +
      Math.min(8, tags.reduce((sum, tag) => sum + (interest.get(tag) || 0), 0)) +
      5 / (1 + ageHours / 36) + engagement +
      (item.repostedBy ? -.5 : .5) - (recent.has(item.id) ? 8 : 0) };
  });
  const ordered = [], creatorCounts = new Map(), tagCounts = new Map();
  while (queue.length) {
    let best = 0, score = -Infinity;
    const reserve = ordered.length % 5 === 2 && queue.some(entry => entry.explore && !creatorCounts.has(entry.author));
    for (let i = 0; i < queue.length; i++) {
      const entry = queue[i];
      if (reserve && !(entry.explore && !creatorCounts.has(entry.author))) continue;
      const adjusted = entry.score - 5 * (creatorCounts.get(entry.author) || 0) - (ordered.at(-1)?.author?.id === entry.author ? 4 : 0) -
        Math.min(4, entry.tags.reduce((sum, tag) => sum + (tagCounts.get(tag) || 0), 0));
      if (adjusted > score) { best = i; score = adjusted; }
    }
    const [entry] = queue.splice(best, 1);
    add(creatorCounts, entry.author, 1, 50);
    for (const tag of entry.tags) add(tagCounts, tag, 1, 50);
    ordered.push({ ...entry.item, recommendation: entry.author === viewerId ? "own" : followsSet.has(entry.author) ? "following" : "suggested" });
  }
  return ordered;
}
function notReported(viewerId, kind, idColumn) {
  return sql`NOT EXISTS (SELECT 1 FROM reports rep WHERE rep.reporter_id = ${viewerId} AND rep.target_type = ${kind} AND rep.target_id = ${idColumn} AND rep.status<>'dismissed')
    AND NOT EXISTS (SELECT 1 FROM discovery_feedback f WHERE f.user_id = ${viewerId} AND f.kind = ${kind} AND f.content_id = ${idColumn} AND f.hidden = 1)`;
}

async function listRotatingPosts(c, viewerId, cursor, limit, previous, followingOnly) {
  const conditions = [publishedContent(posts), eq(posts.isArchived, false), postAudienceCondition(viewerId)];
  const personalized = !followingOnly && c.req.query("rank") === "personalized";
  if (personalized) conditions.push(eq(users.status, "active"), notReported(viewerId, "post", posts.id));
  if (followingOnly) conditions.push(sql`(${posts.userId} = ${viewerId} OR EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ${viewerId} AND f.following_id = ${posts.userId}))`);
  const base = (selection) => db(c).select(selection).from(posts).innerJoin(users, eq(users.id, posts.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id));
  const result = await rotatingPage({ conditions, dateColumn: posts.createdAt, idColumn: posts.id, cursor, previous, limit,
    fresh: personalized && c.req.query("fresh") === "1" ? 2 : false,
    explore: sql`EXISTS (SELECT 1 FROM post_media pm JOIN media m ON m.id = pm.media_id WHERE pm.post_id = ${posts.id} AND m.kind = 'video')
      AND (SELECT COUNT(*) FROM (SELECT 1 FROM post_views pv WHERE pv.post_id = ${posts.id} LIMIT 30)) < 30`,
    seenAt: (tier, cutoff, fresh) => {
      const viewed = sql`EXISTS (SELECT 1 FROM post_views pv WHERE pv.post_id = ${posts.id} AND pv.user_id = ${viewerId} AND pv.viewed_at <= ${cutoff})`;
      return fresh ? freshCondition(viewerId, "post", posts.id, viewed, tier, cutoff, fresh) : tier ? viewed : sql`NOT ${viewed}`;
    },
    count: async (where) => Number((await base({ n: sql`count(*)` }).where(and(...where)))[0].n),
    anchors: async (where, size, offset) => {
      const total = base({ count: sql`count(*)` }).where(and(...where));
      return base({ id: posts.id, createdAt: posts.createdAt }).where(and(...where))
        .orderBy(desc(posts.createdAt), desc(posts.id)).limit(size)
        .offset(offset ?? sql`abs(random() % max(1, (${total})))`);
    },
    rows: async (where, size, offset) => base(postColumns).where(and(...where)).orderBy(desc(posts.createdAt), desc(posts.id)).limit(size).offset(offset),
  });
  let items = await hydratePosts(c, result.rows, viewerId);
  if (personalized) items = await rankDiscovery(c, viewerId, "post", items, previous, result.fresh);
  await recordFeedDelivery(c, viewerId, "post", items, result, !cursor);
  return { items: items.map((item) => ({ ...item, feedUnseen: result.tier === 0 || result.fresh === 2 && result.tier === 1 })), nextCursor: result.nextCursor, nextHasUnseen: result.nextHasUnseen };
}

async function assertMediaOwnership(c, mediaIds, ownerId) {
  if (mediaIds.length === 0) return [];
  const rows = await db(c).select({ id: media.id, kind: media.kind, purpose: media.purpose }).from(media).where(and(inArray(media.id, mediaIds), eq(media.ownerId, ownerId)));
  if (rows.length !== mediaIds.length) {
    throw new Error("One or more media items do not belong to you");
  }
  return rows;
}
__name(assertMediaOwnership, "assertMediaOwnership");

// src/routes/posts.ts
var postsRouter = new Hono3();
var commentsRouter = new Hono3();
var writeLimit = rateLimit({ bucket: "write", limit: 60, windowMs: 60 * 1e3 });
postsRouter.get("/feed", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const query = parseOrThrow(feedQuerySchema, {
    cursor: c.req.query("cursor"),
    limit: c.req.query("limit") ?? void 0,
    mode: c.req.query("mode") ?? void 0
  });
  if (!viewer) return c.json({ items: [], nextCursor: null });
  if (query.mode === "rotate" || query.mode === "rotate_following") return c.json(await listRotatingPosts(c, viewer.id, query.cursor, query.limit, c.req.query("previous"), query.mode === "rotate_following"));
  if (query.mode === "home" || query.mode === "home_following") return c.json(await listHomePosts(c, viewer.id, query.cursor, query.limit, query.mode === "home_following"));
  if (query.mode === "recommended") {
    return c.json(await listRecommendedPosts(c, viewer.id, query.cursor, query.limit));
  }
  if (query.mode === "all") {
    return c.json(await listAllPosts(c, viewer.id, query.cursor, query.limit));
  }
  const authors = await visibleAuthorIds(c, viewer.id);
  return c.json(await listPosts(c, viewer.id, { authorIds: authors, cursor: query.cursor, limit: query.limit }));
});
postsRouter.post("/", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const input = parseOrThrow(createPostSchema, await jsonBody(c));
  let postMediaRows;
  try {
    postMediaRows = await assertMediaOwnership(c, input.mediaIds, user.id);
  } catch {
    throw forbidden("You can only publish media you uploaded");
  }
  if (input.visibility !== "public" && postMediaRows.some((item) => item.purpose === "avatar")) {
    throw badRequest("Choose another image for a restricted post; profile photos are public.");
  }
  const nowMs = Date.now();
  const postId = nextId();
  const conn = db(c);
  await conn.batch([
    conn.insert(posts).values({
      id: postId,
      userId: user.id,
      caption: input.caption ?? "",
      location: input.location ?? null,
      textBg: input.textBg ?? null,
      textColor: input.textColor ?? null,
      visibility: input.visibility,
      musicId: input.musicId ?? null,
      createdAt: nowMs,
      updatedAt: nowMs
    }),
    ...input.mediaIds.map(
      (mediaId, index2) => conn.insert(postMedia).values({ id: nextId(), postId, mediaId, position: index2, altText: input.mediaAlt?.[index2] || null })
    )
  ]);
  const post = await getPost(c, postId, user.id);
  await notifyMentions(c, user.id, user.id, "post", postId, input.caption, input.visibility);
  return c.json({ post }, 201);
});
postsRouter.get("/:id", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const post = await getPost(c, c.req.param("id"), viewer?.id ?? null);
  if (!post) throw notFound("Post not found");
  if (!await canViewOwnerContent(c, viewer?.id ?? null, post.author.id)) {
    throw notFound("Post not found");
  }
  return c.json({ post });
});
postsRouter.patch("/:id", requireAuth, async (c) => {
  const user = currentUser(c);
  const input = parseOrThrow(updatePostSchema, await jsonBody(c));
  const id2 = c.req.param("id");
  const rows = await db(c).select({ userId: posts.userId }).from(posts).where(eq(posts.id, id2)).limit(1);
  const row = rows[0];
  if (!row || row.userId !== user.id) throw notFound("Post not found");
  await db(c).update(posts).set({
    ...input.caption !== void 0 ? { caption: input.caption } : {},
    ...input.location !== void 0 ? { location: input.location || null } : {},
    updatedAt: Date.now()
  }).where(and(eq(posts.id, id2),publishedContent(posts)));
  const post = await getPost(c,id2,user.id);
  if (!post) throw notFound("Post not found");
  return c.json({post});
});
postsRouter.delete("/:id", requireAuth, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select({ userId: posts.userId }).from(posts).where(eq(posts.id, id2)).limit(1);
  const row = rows[0];
  if (!row || row.userId !== user.id) throw notFound("Post not found");
  await db(c).update(posts).set({ deletedAt: Date.now() }).where(eq(posts.id, id2));
  return c.json({ ok: true });
});
async function assertPostVisible(c, postId, viewerId) {
  const [row] = await db(c).select({ userId: posts.userId }).from(posts).innerJoin(users, eq(users.id, posts.userId))
    .where(and(eq(posts.id, postId), publishedContent(posts), postAudienceCondition(viewerId, true))).limit(1);
  if (!row) throw notFound("Post not found");
  return row.userId;
}
__name(assertPostVisible, "assertPostVisible");
postsRouter.post("/:id/view", requireAuth, rateLimit({ bucket: "post_view", limit: 120, windowMs: 60 * 1e3 }), async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("id");
  await assertPostVisible(c, postId, user.id);
  await c.env.DB.prepare("INSERT OR IGNORE INTO post_views (post_id,user_id,viewed_at) VALUES (?,?,?)").bind(postId, user.id, Date.now()).run();
  const count = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM post_views WHERE post_id = ?").bind(postId).first();
  return c.json({ ok: true, viewCount: Number(count?.n || 0) });
});
postsRouter.post("/:id/like", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const authorId = await assertPostVisible(c, id2, user.id);
  await db(c).insert(postLikes).values({ postId: id2, userId: user.id, createdAt: Date.now() }).onConflictDoNothing();
  await notify(c, {
    userId: authorId,
    actorId: user.id,
    type: "like",
    entityType: "post",
    entityId: id2,
    dedupeKey: `like:${id2}:${user.id}`
  });
  return c.json({ liked: true });
});
postsRouter.delete("/:id/like", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const authorId = await assertPostVisible(c, id2, user.id);
  await db(c).delete(postLikes).where(and(eq(postLikes.postId, id2), eq(postLikes.userId, user.id)));
  await removeNotification(c, authorId, `like:${id2}:${user.id}`);
  return c.json({ liked: false });
});
postsRouter.post("/:id/save", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await assertPostVisible(c, id2, user.id);
  await db(c).insert(savedPosts).values({ postId: id2, userId: user.id, createdAt: Date.now() }).onConflictDoNothing();
  return c.json({ saved: true });
});
postsRouter.delete("/:id/save", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await db(c).delete(savedPosts).where(and(eq(savedPosts.postId, id2), eq(savedPosts.userId, user.id)));
  return c.json({ saved: false });
});
postsRouter.post("/:id/repost", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const authorId = await assertPostVisible(c, id2, user.id);
  if (await c.env.DB.prepare("SELECT 1 FROM posts WHERE id = ? AND circle_id IS NOT NULL").bind(id2).first()) {
    throw forbidden("Circle posts cannot be reposted");
  }
  await db(c).insert(reposts).values({ postId: id2, userId: user.id, createdAt: Date.now() }).onConflictDoNothing();
  if (authorId !== user.id) {
    await notify(c, {
      userId: authorId,
      actorId: user.id,
      type: "repost",
      entityType: "post",
      entityId: id2,
      dedupeKey: `repost:${id2}:${user.id}`
    });
  }
  const countRows = await db(c).select({ n: sql`count(*)` }).from(reposts).where(eq(reposts.postId, id2));
  return c.json({ reposted: true, repostCount: Number(countRows[0]?.n || 0) });
});
postsRouter.delete("/:id/repost", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await assertPostVisible(c, id2, user.id);
  await db(c).delete(reposts).where(and(eq(reposts.postId, id2), eq(reposts.userId, user.id)));
  const countRows = await db(c).select({ n: sql`count(*)` }).from(reposts).where(eq(reposts.postId, id2));
  return c.json({ reposted: false, repostCount: Number(countRows[0]?.n || 0) });
});
postsRouter.post("/:id/collaborators", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("id");
  const owned = await db(c).select({ userId: posts.userId, deletedAt: posts.deletedAt }).from(posts).where(and(eq(posts.id, postId), publishedContent(posts))).limit(1);
  const post2 = owned[0];
  if (!post2 || post2.deletedAt) throw notFound("Post not found");
  if (post2.userId !== user.id) throw forbidden("Only the post owner can invite collaborators");
  const body = await c.req.json().catch(() => ({}));
  const username = typeof body.username === "string" ? body.username.trim().replace(/^@/, "").toLowerCase() : "";
  if (!username) throw badRequest("Who do you want to collaborate with?");
  const rows = await db(c).select({ id: users.id }).from(users).where(sql`lower(${users.username}) = ${username}`).limit(1);
  const invitee = rows[0];
  if (!invitee) throw notFound("No ALIX account with that username");
  if (invitee.id === user.id) throw badRequest("You already own this post");
  if (await isBlocked(c, user.id, invitee.id)) throw forbidden("You cannot invite this account");
  await db(c).insert(postCollaborators).values({
    postId,
    userId: invitee.id,
    status: "pending",
    invitedBy: user.id,
    createdAt: Date.now()
  }).onConflictDoUpdate({
    target: [postCollaborators.postId, postCollaborators.userId],
    set: { status: "pending", invitedBy: user.id, createdAt: Date.now(), respondedAt: null }
  });
  await notify(c, {
    userId: invitee.id,
    actorId: user.id,
    type: "collaboration_invite",
    entityType: "post",
    entityId: postId,
    preview: "invited you to collaborate",
    dedupeKey: `collab:${postId}:${invitee.id}`
  });
  return c.json({ invited: true }, 201);
});
postsRouter.get("/saved/me", requireAuth, async (c) => {
  const user = currentUser(c);
  const limit = limitSchema.parse(c.req.query("limit") ?? void 0);
  const rows = await db(c).select({ postId: savedPosts.postId }).from(savedPosts).where(eq(savedPosts.userId, user.id)).orderBy(desc(savedPosts.createdAt)).limit(limit);
  const items = [];
  for (const row of rows) {
    const post = await getPost(c, row.postId, user.id);
    if (post) items.push(post);
  }
  return c.json({ items, nextCursor: null });
});
function commentPaging(c, dateColumn, idColumn, likesColumn, ascendingByDefault) {
  const sort = c.req.query("sort");
  const relevant = sort === "relevance";
  const ascending = !relevant && sort !== "newest" && ascendingByDefault;
  const cursor = relevant ? decodeHomeCursor(c.req.query("cursor")) : decodeCursor(c.req.query("cursor"));
  const comparison = ascending ? gt : lt;
  const dateOrder = ascending ? asc : desc;
  const byDate = cursor && or(comparison(dateColumn, cursor.createdAt), and(eq(dateColumn, cursor.createdAt), comparison(idColumn, cursor.id)));
  return {
    cursor,
    boundary: relevant && cursor ? or(lt(likesColumn, cursor.likes), and(eq(likesColumn, cursor.likes), byDate)) : byDate || void 0,
    order: [...relevant ? [desc(likesColumn)] : [], dateOrder(dateColumn), dateOrder(idColumn)],
    next: row => relevant ? encodeHomeCursor(row) : encodeCursor(row.createdAt, row.id),
    defaultOrder: sort !== "newest" && !relevant,
  };
}
postsRouter.get("/:id/comments", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const postId = c.req.param("id");
  const size = Math.min(100, Math.max(1, Number.parseInt(c.req.query("limit"), 10) || 100));
  await assertPostVisible(c, postId, viewer?.id ?? null);
  const likeCount = sql`(SELECT COUNT(*) FROM comment_likes likes WHERE likes.comment_id = ${comments.id})`;
  const paging = commentPaging(c, comments.createdAt, comments.id, likeCount, true);
  const selectComments = () => db(c).select({
    id: comments.id,
    postId: comments.postId,
    body: comments.body,
    parentId: comments.parentId,
    likeCount,
    createdAt: comments.createdAt,
    authorId: comments.userId,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(comments).innerJoin(users, eq(users.id, comments.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id));
  const rows = await selectComments().where(
    and(
      eq(comments.postId, postId),
      isNull(comments.deletedAt),
      paging.boundary
    )
  ).orderBy(...paging.order).limit(size + 1);
  const hasMore = rows.length > size;
  if (hasMore) rows.pop();
  const last = rows[rows.length - 1];
  const focus = c.req.query("focus");
  if (!paging.cursor && /^[0-9A-Z]{26}$/.test(focus || "") && !rows.some(row => row.id === focus)) {
    const [match] = await selectComments().where(and(eq(comments.postId, postId), eq(comments.id, focus), isNull(comments.deletedAt))).limit(1);
    if (match) rows.push(match);
  }
  const liked = /* @__PURE__ */ new Set();
  if (viewer && rows.length > 0) {
    const ids = rows.map(row => row.id);
    const result = await db(c).batch(Array.from({ length: Math.ceil(ids.length / 90) }, (_, i) =>
      db(c).select({ commentId: commentLikes.commentId }).from(commentLikes).where(and(eq(commentLikes.userId, viewer.id), inArray(commentLikes.commentId, ids.slice(i * 90, (i + 1) * 90))))
    ));
    for (const r of result.flat()) liked.add(r.commentId);
  }
  const items = rows.map((row) => ({
    id: row.id,
    postId: row.postId,
    author: authorFrom(row),
    body: row.body,
    parentId: row.parentId,
    likeCount: row.likeCount,
    likedByMe: liked.has(row.id),
    isMine: viewer?.id === row.authorId,
    createdAt: new Date(row.createdAt).toISOString()
  }));
  return c.json({ items, nextCursor: hasMore && last ? paging.next(last) : null });
});
// Set the stored total to the indexed live count, including on databases
// that already maintain counters through triggers.
async function refreshCommentCount(c, kind, id) {
  const names = kind === "reel" ? ["reels", "reel_comments", "reel_id"] : ["posts", "comments", "post_id"];
  return (await c.env.DB.prepare(
    `UPDATE ${names[0]} SET comment_count = (SELECT COUNT(*) FROM ${names[1]} WHERE ${names[2]} = ? AND deleted_at IS NULL)
      WHERE id = ? RETURNING comment_count`
  ).bind(id, id).first())?.comment_count ?? 0;
}
postsRouter.post("/:id/comments", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("id");
  const input = parseOrThrow(createCommentSchema, await jsonBody(c));
  const [post] = await db(c).select({ circleId:sql`posts.circle_id`, authorId: posts.userId, visibility: sql`CASE WHEN posts.circle_id IS NOT NULL THEN 'private' ELSE posts.visibility END` }).from(posts).innerJoin(users, eq(users.id, posts.userId))
    .where(and(eq(posts.id, postId), publishedContent(posts), postAudienceCondition(user.id, true))).limit(1);
  if (!post) throw notFound("Post not found");
  if(post.circleId && !(await circleMemberRow(c,post.circleId,user.id))?.discussion) throw forbidden("Discussions are off for this circle");
  const authorId = post.authorId;
  const [commentAuthor] = await db(c).select({ isVerified: users.isVerified, verificationColor: users.verificationColor }).from(users).where(eq(users.id, user.id)).limit(1);
  if (input.parentId) {
    const parent = await db(c).select({ postId: comments.postId, userId: comments.userId }).from(comments).where(and(eq(comments.id, input.parentId), isNull(comments.deletedAt))).limit(1);
    if (!parent[0] || parent[0].postId !== postId) throw badRequest("That comment does not belong to this post");
  }
  const id2 = nextId();
  await db(c).insert(comments).values({
    id: id2,
    postId,
    userId: user.id,
    parentId: input.parentId ?? null,
    body: input.body,
    createdAt: Date.now()
  });
  const commentCount = await refreshCommentCount(c, "post", postId);
  if(post.circleId) emitCommunity(c,"circle",post.circleId,"Joined a discussion");
  else await notify(c, {
    userId: authorId,
    actorId: user.id,
    type: "comment",
    entityType: "post",
    entityId: postId,
    preview: input.body,
    dedupeKey: `comment:${id2}`
  });
  await notifyMentions(c, user.id, authorId, "post", postId, input.body, post.visibility, id2);
  return c.json(
    {
      commentCount,
      comment: {
        id: id2,
        postId,
        author: {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          avatarUrl: user.avatarMediaId ? `/media/${user.avatarMediaId}?variant=avatar` : null,
          isVerified: Boolean(commentAuthor?.isVerified),
          badgeColor: commentAuthor?.verificationColor ?? "blue"
        },
        body: input.body,
        parentId: input.parentId ?? null,
        likeCount: 0,
        likedByMe: false,
        isMine: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    },
    201
  );
});
commentsRouter.patch("/:id", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c), id = c.req.param("id");
  const { body } = parseOrThrow(createCommentSchema, await jsonBody(c));
  const [comment] = await db(c).select({ userId: comments.userId, postId: comments.postId }).from(comments).where(and(eq(comments.id, id), isNull(comments.deletedAt))).limit(1);
  if (!comment) throw notFound("Comment not found");
  if (comment.userId !== user.id) throw forbidden("You can only edit your own comments");
  await assertPostVisible(c, comment.postId, user.id);
  await db(c).update(comments).set({ body }).where(and(eq(comments.id, id), eq(comments.userId, user.id), isNull(comments.deletedAt)));
  return c.json({ id, body });
});
commentsRouter.delete("/:id", requireAuth, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select({ userId: comments.userId, postId: comments.postId }).from(comments).where(eq(comments.id, id2)).limit(1);
  const row = rows[0];
  if (!row) throw notFound("Comment not found");
  const postRows = await db(c).select({ userId: posts.userId }).from(posts).where(eq(posts.id, row.postId)).limit(1);
  const isPostOwner = postRows[0]?.userId === user.id;
  if (row.userId !== user.id && !isPostOwner) throw forbidden("You cannot delete that comment");
  await db(c).update(comments).set({ deletedAt: Date.now() }).where(eq(comments.id, id2));
  return c.json({ ok: true, commentCount: await refreshCommentCount(c, "post", row.postId) });
});
commentsRouter.post("/:id/like", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select({ userId: comments.userId, postId: comments.postId }).from(comments).where(and(eq(comments.id, id2), isNull(comments.deletedAt))).limit(1);
  const row = rows[0];
  if (!row) throw notFound("Comment not found");
  await assertPostVisible(c, row.postId, user.id);
  await db(c).insert(commentLikes).values({ commentId: id2, userId: user.id, createdAt: Date.now() }).onConflictDoNothing();
  await notify(c, {
    userId: row.userId,
    actorId: user.id,
    type: "comment_like",
    entityType: "comment",
    entityId: id2,
    dedupeKey: `comment_like:${id2}:${user.id}`
  });
  return c.json({ liked: true });
});
commentsRouter.delete("/:id/like", requireAuth, writeLimit, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await db(c).delete(commentLikes).where(and(eq(commentLikes.commentId, id2), eq(commentLikes.userId, user.id)));
  return c.json({ liked: false });
});

// src/services/stories.ts
var STORY_TTL_MS2 = 24 * 60 * 60 * 1e3;
var storyColumns = {
  circleId: sql`stories.circle_id`,
  groupId: sql`stories.group_id`,
  id: stories.id,
  caption: stories.caption,
  overlay: stories.overlay,
  audience: stories.audience,
  viewCount: stories.viewCount,
  expiresAt: stories.expiresAt,
  createdAt: stories.createdAt,
  authorId: stories.userId,
  username: users.username,
  fullName: users.fullName,
  avatarMediaId: userProfiles.avatarMediaId,
  isVerified: users.isVerified,
  verificationColor: users.verificationColor,
  mediaId: media.id,
  kind: media.kind,
  width: media.width,
  height: media.height,
  durationMs: media.durationMs,
  blurhash: media.blurhash,
  thumbKey: media.thumbKey
};
function mediaRef(row) {
  return {
    id: row.mediaId,
    kind: row.kind,
    url: mediaUrl(row.mediaId),
    thumbUrl: thumbUrl(row.mediaId),
    hasThumbnail: row.kind === "image" || !!row.thumbKey,
    width: row.width,
    height: row.height,
    durationMs: row.durationMs,
    blurhash: row.blurhash
  };
}
__name(mediaRef, "mediaRef");
function parseOverlay(raw2) {
  if (!raw2) return null;
  try {
    return JSON.parse(raw2);
  } catch {
    return null;
  }
}
__name(parseOverlay, "parseOverlay");
async function storyVisible(c, viewerId, row) {
  if (row.groupId) return !!viewerId && !!await c.env.DB.prepare(`SELECT 1 FROM conversations g
    JOIN conversation_participants p ON p.conversation_id=g.id
    WHERE g.id=?1 AND g.is_group=1 AND p.user_id=?2 AND NOT EXISTS
    (SELECT 1 FROM blocks WHERE (blocker_id=?2 AND blocked_id=?3) OR (blocked_id=?2 AND blocker_id=?3))`)
    .bind(row.groupId,viewerId,row.authorId).first();
  if (row.circleId) return !!viewerId && !!await circleMemberRow(c,row.circleId,viewerId) &&
    !await c.env.DB.prepare("SELECT 1 FROM blocks WHERE (blocker_id=?1 AND blocked_id=?2) OR (blocked_id=?2 AND blocker_id=?1)").bind(viewerId,row.authorId).first();
  if (row.authorId === viewerId) return true;
  if (row.audience === "private") return false;
  if (!await canViewOwnerContent(c, viewerId, row.authorId)) return false;
  return row.audience !== "followers" || !!viewerId && await isFollowing(c, viewerId, row.authorId);
}
function toStory(row, viewedByMe, viewerId) {
  const overlay = parseOverlay(row.overlay);
  if (viewerId !== row.authorId) {
    for (const layer of overlay?.scene?.layers ?? []) delete layer.correct;
  }
  const storyMedia = mediaRef(row);
  if (row.groupId) {
    const privateUrl = url => url ? url + (url.includes("?") ? "&" : "?") + "groupStory=" + encodeURIComponent(row.id) : url;
    storyMedia.url = privateUrl(storyMedia.url);
    storyMedia.thumbUrl = privateUrl(storyMedia.thumbUrl);
    for (const layer of overlay?.scene?.layers ?? []) {
      if (layer.kind === "image" && /^[0-9A-Z]{26}$/.test(layer.mediaId || "")) layer.previewUrl = privateUrl(mediaUrl(layer.mediaId));
    }
  }
  return {
    id: row.id,
    author: authorFrom(row),
    media: storyMedia,
    caption: row.caption,
    overlay,
    audience: row.groupId ? "group" : row.circleId ? "circle" : row.audience,
    groupId: row.groupId || undefined,
    viewCount: row.viewCount,
    viewedByMe,
    expiresAt: new Date(row.expiresAt).toISOString(),
    createdAt: new Date(row.createdAt).toISOString()
  };
}
__name(toStory, "toStory");
async function listStoryGroups(c, viewerId, authorIds) {
  if (authorIds.length === 0) return [];
  const rows = await db(c).select(storyColumns).from(stories).innerJoin(users, eq(users.id, stories.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, stories.mediaId)).where(
    and(
      or(and(sql`stories.circle_id IS NULL AND stories.group_id IS NULL`,inArray(stories.userId, authorIds),
        or(eq(stories.userId, viewerId), ne(stories.audience, "private"))),
        sql`EXISTS(SELECT 1 FROM circle_members cm JOIN circle_groups cg ON cg.id=cm.circle_id WHERE cg.deleted_at IS NULL AND cm.circle_id=stories.circle_id AND cm.user_id=${viewerId})
          AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker_id=${viewerId} AND blocked_id=stories.user_id) OR (blocked_id=${viewerId} AND blocker_id=stories.user_id))`,
        sql`EXISTS(SELECT 1 FROM conversation_participants p JOIN conversations g ON g.id=p.conversation_id
          WHERE g.is_group=1 AND g.id=stories.group_id AND p.user_id=${viewerId})
          AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker_id=${viewerId} AND blocked_id=stories.user_id) OR (blocked_id=${viewerId} AND blocker_id=stories.user_id))`),
      isNull(stories.deletedAt),
      gt(stories.expiresAt, Date.now()),
      eq(media.status, "ready")
    )
  ).orderBy(desc(stories.createdAt));
  if (rows.length === 0) return [];
  const seen = await db(c).select({ storyId: storyViews.storyId }).from(storyViews).where(
    and(
      eq(storyViews.viewerId, viewerId),
      inArray(
        storyViews.storyId,
        rows.map((r) => r.id)
      )
    )
  );
  const seenSet = new Set(seen.map((s) => s.storyId));
  const groupIds = [...new Set(rows.map(row => row.groupId).filter(Boolean))];
  const communityGroups = new Map();
  for (let start = 0; start < groupIds.length; start += 80) {
    const ids = groupIds.slice(start, start + 80);
    const info = await c.env.DB.prepare(`SELECT id,title,avatar_url,is_verified FROM conversations WHERE is_group=1 AND id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all();
    for (const group of info.results) communityGroups.set(group.id, {id:group.id,title:group.title || "Group",avatarUrl:group.avatar_url,isVerified:!!group.is_verified});
  }
  const groups = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const groupKey = row.groupId ? "group:" + row.groupId : "user:" + row.authorId;
    let group3 = groups.get(groupKey);
    if (!group3) {
      group3 = { author: authorFrom(row), communityGroup: row.groupId ? communityGroups.get(row.groupId) : undefined, stories: [], hasUnseen: false };
      groups.set(groupKey, group3);
    }
    const story = toStory(row, row.authorId === viewerId || seenSet.has(row.id), viewerId);
    group3.stories.push(story);
    if (!story.viewedByMe) group3.hasUnseen = true;
  }
  const list = [...groups.values()];
  for (const group3 of list) group3.stories.reverse();
  list.sort((a, b) => {
    if (!a.communityGroup && a.author.id === viewerId) return -1;
    if (!b.communityGroup && b.author.id === viewerId) return 1;
    if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
    return 0;
  });
  return list;
}
__name(listStoryGroups, "listStoryGroups");
async function getStory(c, storyId) {
  const rows = await db(c).select(storyColumns).from(stories).innerJoin(users, eq(users.id, stories.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, stories.mediaId)).where(and(eq(stories.id, storyId), isNull(stories.deletedAt))).limit(1);
  return rows[0] ?? null;
}
__name(getStory, "getStory");
async function storiesForMessages(c, ids, viewerId) {
  if (ids.length === 0) return /* @__PURE__ */ new Map();
  const rows = await db(c).select(storyColumns).from(stories).innerJoin(users, eq(users.id, stories.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, stories.mediaId)).where(and(inArray(stories.id, ids), isNull(stories.deletedAt)));
  const result = new Map();
  for (const row of rows) {
    if (row.expiresAt > Date.now() && await storyVisible(c, viewerId, row)) result.set(row.id, toStory(row, false, viewerId));
  }
  return result;
}
__name(storiesForMessages, "storiesForMessages");
async function recordStoryView(c, storyId, viewerId) {
  await db(c).insert(storyViews).values({ storyId, viewerId, viewedAt: Date.now() }).onConflictDoNothing();
}
__name(recordStoryView, "recordStoryView");
async function listStoryViewers(c, storyId) {
  return db(c).select({
    id: users.id,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    viewedAt: storyViews.viewedAt
  }).from(storyViews).innerJoin(users, eq(users.id, storyViews.viewerId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).where(eq(storyViews.storyId, storyId)).orderBy(desc(storyViews.viewedAt)).limit(200);
}
__name(listStoryViewers, "listStoryViewers");
async function listHighlights(c, ownerId) {
  const rows = await db(c).select({
    id: storyHighlights.id,
    title: storyHighlights.title,
    coverMediaId: storyHighlights.coverMediaId
  }).from(storyHighlights).where(eq(storyHighlights.userId, ownerId)).orderBy(desc(storyHighlights.position), desc(storyHighlights.createdAt));
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const items = await db(c).select({
    highlightId: highlightItems.highlightId,
    mediaId: stories.mediaId,
    position: highlightItems.position
  }).from(highlightItems).innerJoin(stories, eq(stories.id, highlightItems.storyId)).where(inArray(highlightItems.highlightId, ids)).orderBy(highlightItems.position);
  const counts = /* @__PURE__ */ new Map();
  const firstMedia = /* @__PURE__ */ new Map();
  for (const item of items) {
    counts.set(item.highlightId, (counts.get(item.highlightId) ?? 0) + 1);
    if (!firstMedia.has(item.highlightId)) firstMedia.set(item.highlightId, item.mediaId);
  }
  return rows.map((row) => {
    const coverId = row.coverMediaId ?? firstMedia.get(row.id) ?? null;
    return {
      id: row.id,
      title: row.title,
      coverUrl: coverId ? `/media/${coverId}?variant=thumb` : null,
      storyCount: counts.get(row.id) ?? 0
    };
  });
}
__name(listHighlights, "listHighlights");
async function listHighlightStories(c, highlightId, viewerId) {
  const rows = await db(c).select({ ...storyColumns, position: highlightItems.position }).from(highlightItems).innerJoin(stories, eq(stories.id, highlightItems.storyId)).innerJoin(users, eq(users.id, stories.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, stories.mediaId)).where(and(eq(highlightItems.highlightId, highlightId), isNull(stories.deletedAt))).orderBy(highlightItems.position);
  const visible = [];
  for (const row of rows) if (await storyVisible(c, viewerId, row)) visible.push(toStory(row, true, viewerId));
  return visible;
}
__name(listHighlightStories, "listHighlightStories");

// src/routes/stories.ts
var storiesRouter = new Hono3();
var highlightsRouter = new Hono3();
var writeLimit2 = rateLimit({ bucket: "write", limit: 60, windowMs: 60 * 1e3 });
storiesRouter.use("*", requireAuth);
highlightsRouter.use("*", requireAuth);
storiesRouter.post("/", writeLimit2, async (c) => {
  const user = currentUser(c);
  const input = await parseOrThrow(createStorySchema, await jsonBody(c));
  if (input.circleId && input.groupId) throw badRequest("Choose either a circle or a group");
  if(input.circleId) await requireCirclePublisher(c,input.circleId,user.id);
  if(input.groupId) {
    const access = await groupAccess(c,input.groupId,user.id);
    if (!access.can.send) throw forbidden("You cannot share stories with this group");
  }
  const stickerIds = [...new Set((input.overlay?.scene?.layers ?? []).filter((layer) => layer.kind === "image").map((layer) => layer.mediaId))];
  const mediaIds = [...new Set([input.mediaId, ...stickerIds])];
  await assertMediaOwnership(c, mediaIds, user.id);
  const rows = await db(c).select().from(media).where(inArray(media.id, mediaIds));
  const assets = new Map(rows.map((row) => [row.id, row]));
  if (!mediaIds.every((id) => assets.get(id)?.status === "ready")) throw badRequest("That media is not ready yet");
  if (stickerIds.some((id) => assets.get(id)?.kind !== "image" || assets.get(id)?.purpose !== "story")) throw badRequest("Story stickers must be image uploads");
  if((input.circleId || input.groupId) && assets.get(input.mediaId)?.purpose!=="story") throw badRequest("Choose a story upload");
  if (assets.get(input.mediaId)?.purpose === "message") throw badRequest("Chat attachments cannot be published as stories");
  const id2 = nextId();
  const now2 = Date.now();
  const database = c.env.DB;
  await database.batch([
    database.prepare("INSERT INTO stories (id, user_id, media_id, caption, overlay, audience, circle_id, group_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(
      id2, user.id, input.mediaId, input.caption ?? "", input.overlay ? JSON.stringify(input.overlay) : null, (input.circleId || input.groupId) ? "private" : input.audience ?? "default", input.circleId??null, input.groupId??null, now2, now2 + STORY_TTL_MS2
    ),
    ...stickerIds.map((id) => database.prepare("INSERT INTO story_assets (story_id, media_id) VALUES (?, ?)").bind(id2, id))
  ]);
  if(input.circleId) emitCommunity(c,"circle",input.circleId,"Shared a story");
  if(input.groupId) emitCommunity(c,"conversation",input.groupId,"Shared a story");
  return c.json({ story: { id: id2, expiresAt: new Date(now2 + STORY_TTL_MS2).toISOString() } }, 201);
});
storiesRouter.get("/", async (c) => {
  const user = currentUser(c);
  const [visible, blocked] = await Promise.all([
    visibleAuthorIds(c, user.id),
    excludeBlocked(c, user.id, [user.id])
  ]);
  const authorIds = [.../* @__PURE__ */ new Set([user.id, ...visible])].filter((id2) => !blocked.has(id2));
  const groups = await listStoryGroups(c, user.id, authorIds);
  return c.json({ groups });
});
storiesRouter.get("/:id{[0-9A-Z]{26}}", async (c) => {
  const user = currentUser(c);
  const story = await getStory(c, c.req.param("id"));
  if (!story || story.expiresAt <= Date.now() || !await storyVisible(c, user.id, story)) throw notFound("Story not found");
  return c.json({ story: toStory(story, false, user.id) });
});
storiesRouter.post("/:id{[0-9A-Z]{26}}/view", writeLimit2, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const story = await getStory(c, id2);
  if (!story || story.expiresAt <= Date.now() || !await storyVisible(c, user.id, story)) throw notFound("Story not found");
  await recordStoryView(c, id2, user.id);
  return c.body(null, 204);
});
async function storyLikeContext(c) {
  const user = currentUser(c);
  const story = await getStory(c, c.req.param("id"));
  if (!story || story.expiresAt <= Date.now() || !await storyVisible(c, user.id, story)) throw notFound("Story not found");
  return { user, story, db: c.env.DB };
}
storiesRouter.get("/:id{[0-9A-Z]{26}}/like", async (c) => {
  const { user, story, db } = await storyLikeContext(c);
  const row = await db.prepare("SELECT 1 FROM story_likes WHERE story_id = ? AND user_id = ?").bind(story.id, user.id).first();
  return c.json({ liked: Boolean(row) });
});
storiesRouter.post("/:id{[0-9A-Z]{26}}/like", writeLimit2, async (c) => {
  const { user, story, db } = await storyLikeContext(c);
  if (story.authorId === user.id) throw forbidden("You cannot like your own story");
  const input = await jsonBody(c);
  if (typeof input?.liked !== "boolean") throw badRequest("Choose a valid story like state");
  const key = `story-like:${story.id}:${user.id}`;
  if (input.liked) {
    const row = await db.prepare("INSERT OR IGNORE INTO story_likes (story_id,user_id,created_at) VALUES (?,?,?) RETURNING user_id")
      .bind(story.id, user.id, Date.now()).first();
    if (row) await notify(c, { userId: story.authorId, actorId: user.id, type: "like", entityType: "story", entityId: story.id, dedupeKey: key });
  } else {
    await db.prepare("DELETE FROM story_likes WHERE story_id = ? AND user_id = ?").bind(story.id, user.id).run();
    await removeNotification(c, story.authorId, key);
  }
  return c.json({ liked: input.liked });
});
async function storyResponseContext(c) {
  const user = currentUser(c);
  const story = await getStory(c, c.req.param("id"));
  if (!story || story.expiresAt <= Date.now() || !await storyVisible(c, user.id, story)) throw notFound("Story not found");
  const layer = parseOverlay(story.overlay)?.scene?.layers?.find((item) => item.id === c.req.param("element"));
  if (!layer || layer.hidden || !["poll", "quiz", "question", "slider"].includes(layer.kind)) throw notFound("Sticker not found");
  return { user, story, layer, db: c.env.DB };
}
async function storyResponseResults(ctx) {
  const { user, story, layer, db } = ctx;
  const mine = await db.prepare("SELECT answer FROM story_responses WHERE story_id = ? AND element_id = ? AND viewer_id = ?").bind(story.id, layer.id, user.id).first();
  const author = story.authorId === user.id;
  if (layer.kind === "question") {
    const rows = author ? await db.prepare("SELECT answer FROM story_responses WHERE story_id = ? AND element_id = ? LIMIT 100").bind(story.id, layer.id).all() : null;
    return { mine: mine?.answer ?? null, answers: rows?.results.map((row) => row.answer) ?? [] };
  }
  if (layer.kind === "slider") {
    const result = author || mine ? await db.prepare("SELECT COUNT(*) AS count, AVG(CAST(answer AS INTEGER)) AS average FROM story_responses WHERE story_id = ? AND element_id = ?").bind(story.id, layer.id).first() : null;
    return { mine: mine?.answer ?? null, count: result?.count ?? 0, average: result?.average ?? null };
  }
  const rows = author || mine ? await db.prepare("SELECT answer, COUNT(*) AS votes FROM story_responses WHERE story_id = ? AND element_id = ? GROUP BY answer").bind(story.id, layer.id).all() : null;
  return { mine: mine?.answer ?? null, votes: layer.options.map((_, index) => rows?.results.find((row) => Number(row.answer) === index)?.votes ?? 0), correct: layer.kind === "quiz" && (author || mine) ? layer.correct : null };
}
storiesRouter.get("/:id{[0-9A-Z]{26}}/responses/:element", async (c) => c.json(await storyResponseResults(await storyResponseContext(c))));
storiesRouter.post("/:id{[0-9A-Z]{26}}/responses/:element", writeLimit2, async (c) => {
  const ctx = await storyResponseContext(c);
  if (ctx.user.id === ctx.story.authorId) throw forbidden("You cannot respond to your own story");
  const { answer } = await jsonBody(c);
  if (typeof answer !== "string" || !answer.trim() || answer.length > 200) throw badRequest("Enter a valid response");
  if (ctx.layer.kind === "slider") {
    if (!/^(?:0|[1-9][0-9]?|100)$/.test(answer)) throw badRequest("Choose a rating between 0 and 100");
  } else if (ctx.layer.kind !== "question" && !ctx.layer.options.some((_, index) => String(index) === answer)) throw badRequest("Choose a valid answer");
  await ctx.db.prepare("INSERT INTO story_responses (story_id, element_id, viewer_id, answer) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(ctx.story.id, ctx.layer.id, ctx.user.id, answer.trim()).run();
  return c.json(await storyResponseResults(ctx));
});
storiesRouter.get("/:id{[0-9A-Z]{26}}/viewers", async (c) => {
  const user = currentUser(c);
  const story = await getStory(c, c.req.param("id"));
  if (!story) throw notFound("Story not found");
  if (story.authorId !== user.id) throw forbidden("Only the author can see viewers");
  const viewers = await listStoryViewers(c, story.id);
  return c.json({
    items: viewers.map((v) => ({
      id: v.id,
      username: v.username,
      fullName: v.fullName,
      avatarUrl: v.avatarMediaId ? `/media/${v.avatarMediaId}?variant=avatar` : null,
      viewedAt: new Date(v.viewedAt).toISOString()
    }))
  });
});
storiesRouter.delete("/:id{[0-9A-Z]{26}}", async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const story = await getStory(c, id2);
  if (!story) throw notFound("Story not found");
  if (story.authorId !== user.id) throw forbidden("You can only delete your own story");
  await db(c).update(stories).set({ deletedAt: Date.now() }).where(eq(stories.id, id2));
  return c.body(null, 204);
});
highlightsRouter.get("/user/:username", async (c) => {
  const viewer = currentUser(c);
  const username = c.req.param("username").toLowerCase();
  const ownerRows = await db(c).select({ id: users.id, username: users.username }).from(users).where(eq(users.username, username)).limit(1);
  const owner = ownerRows[0];
  if (!owner) throw notFound("Profile not found");
  if (owner.id !== viewer.id) {
    const allowed = await canViewOwnerContent(c, viewer.id, owner.id);
    if (!allowed) return c.json({ items: [] });
  }
  return c.json({ items: await listHighlights(c, owner.id) });
});
highlightsRouter.get("/:id{[0-9A-Z]{26}}", async (c) => {
  const viewer = currentUser(c);
  const rows = await db(c).select().from(storyHighlights).where(eq(storyHighlights.id, c.req.param("id"))).limit(1);
  const highlight = rows[0];
  if (!highlight) throw notFound("Highlight not found");
  if (highlight.userId !== viewer.id) {
    const allowed = await canViewOwnerContent(c, viewer.id, highlight.userId);
    if (!allowed) throw notFound("Highlight not found");
  }
  return c.json({
    highlight: { id: highlight.id, title: highlight.title },
    stories: await listHighlightStories(c, highlight.id, viewer.id)
  });
});
highlightsRouter.post("/", writeLimit2, async (c) => {
  const user = currentUser(c);
  const input = await parseOrThrow(highlightSchema, await jsonBody(c));
  if (input.storyIds?.length) {
    const owned = await db(c).select({ id: stories.id }).from(stories).where(and(eq(stories.userId, user.id), isNull(stories.deletedAt)));
    const ownIds = new Set(owned.map((s) => s.id));
    if (input.storyIds.some((storyId) => !ownIds.has(storyId))) {
      throw badRequest("You can only add your own stories to a highlight");
    }
  }
  const id2 = nextId();
  await db(c).insert(storyHighlights).values({
    id: id2,
    userId: user.id,
    title: input.title,
    coverMediaId: input.coverMediaId ?? null,
    position: Date.now(),
    createdAt: Date.now()
  });
  if (input.storyIds?.length) {
    await db(c).insert(highlightItems).values(
      input.storyIds.map((storyId, index2) => ({
        id: nextId(),
        highlightId: id2,
        storyId,
        position: index2
      }))
    );
  }
  return c.json({ id: id2 }, 201);
});
highlightsRouter.post("/:id{[0-9A-Z]{26}}/items", writeLimit2, async (c) => {
  const user = currentUser(c);
  const highlightId = c.req.param("id");
  const rows = await db(c).select().from(storyHighlights).where(eq(storyHighlights.id, highlightId)).limit(1);
  if (!rows[0]) throw notFound("Highlight not found");
  if (rows[0].userId !== user.id) throw forbidden("Not your highlight");
  const body = await jsonBody(c);
  if (typeof body.storyId !== "string" || !idSchema.safeParse(body.storyId).success) {
    throw badRequest("A valid storyId is required");
  }
  const storyId = body.storyId;
  const story = await getStory(c, storyId);
  if (!story || story.authorId !== user.id) throw badRequest("Story not found");
  await db(c).insert(highlightItems).values({ id: nextId(), highlightId, storyId, position: Date.now() }).onConflictDoNothing();
  return c.json({ ok: true }, 201);
});
highlightsRouter.delete("/:id{[0-9A-Z]{26}}", async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select().from(storyHighlights).where(eq(storyHighlights.id, c.req.param("id"))).limit(1);
  if (!rows[0]) throw notFound("Highlight not found");
  if (rows[0].userId !== user.id) throw forbidden("Not your highlight");
  await db(c).delete(storyHighlights).where(eq(storyHighlights.id, rows[0].id));
  return c.body(null, 204);
});

// src/routes/reels.ts
var reelsRouter = new Hono3();
var writeLimit3 = rateLimit({ bucket: "write", limit: 60, windowMs: 60 * 1e3 });
var columns = {
  id: reels.id,
  caption: reels.caption,
  audioTitle: reels.audioTitle,
  likeCount: reels.likeCount,
  viewCount: reels.viewCount,
  commentCount: reels.commentCount,
  createdAt: reels.createdAt,
  authorId: reels.userId,
  authorIsPrivate: users.isPrivate,
  username: users.username,
  fullName: users.fullName,
  avatarMediaId: userProfiles.avatarMediaId,
  isVerified: users.isVerified,
  verificationColor: users.verificationColor,
  mediaId: media.id,
  kind: media.kind,
  width: media.width,
  height: media.height,
  durationMs: media.durationMs,
  blurhash: media.blurhash,
  thumbKey: media.thumbKey
};
async function hydrate(c, rows, viewerId) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [likes, saves] = await Promise.all([
    viewerId ? db(c).select({ reelId: reelLikes.reelId }).from(reelLikes).where(and(eq(reelLikes.userId, viewerId), inArray(reelLikes.reelId, ids))) : Promise.resolve([]),
    viewerId ? db(c).select({ reelId: savedReels.reelId }).from(savedReels).where(and(eq(savedReels.userId, viewerId), inArray(savedReels.reelId, ids))) : Promise.resolve([])
  ]);
  const liked = new Set(likes.map((l) => l.reelId));
  const saved = new Set(saves.map((s) => s.reelId));
  return rows.map((row) => ({
    id: row.id,
    author: authorFrom(row),
    visibility: row.authorIsPrivate === false ? "public" : "followers",
    media: {
      id: row.mediaId,
      kind: row.kind,
      url: `/media/${row.mediaId}`,
      thumbUrl: row.thumbKey ? `/media/${row.mediaId}?variant=thumb` : null,
      hasThumbnail: !!row.thumbKey,
      width: row.width,
      height: row.height,
      durationMs: row.durationMs,
      blurhash: row.blurhash
    },
    caption: row.caption,
    audioTitle: row.audioTitle,
    music: null,
    likeCount: row.likeCount,
    viewCount: Number(row.viewCount || 0),
    commentCount: row.commentCount,
    likedByMe: liked.has(row.id),
    savedByMe: saved.has(row.id),
    createdAt: new Date(row.createdAt).toISOString()
  }));
}
__name(hydrate, "hydrate");
reelsRouter.use("*", optionalAuth);
reelsRouter.get("/", async (c) => {
  const viewer = c.get("user");
  const limit = limitSchema.parse(c.req.query("limit") ?? 10);
  const cursor = decodeCursor(c.req.query("cursor"));
  if (viewer && ["home_rotating", "for_you", "home_latest"].includes(c.req.query("mode"))) {
    const personalized = c.req.query("mode") === "for_you" || c.req.query("rank") === "personalized";
    const chronological = c.req.query("mode") === "home_latest";
    const publicDiscovery = chronological || c.req.query("scope") === "all" || c.req.query("mode") === "for_you";
    const conditions = [publishedContent(reels), eq(media.status, "ready"), sql`(${reels.userId} = ${viewer.id} OR (
      NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ${viewer.id} AND b.blocked_id = ${reels.userId}) OR (b.blocker_id = ${reels.userId} AND b.blocked_id = ${viewer.id}))
      AND (EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ${viewer.id} AND f.following_id = ${reels.userId}) OR (${publicDiscovery} AND ${users.isPrivate} = 0 AND ${users.status} = 'active'))
    ))`];
    if (personalized) conditions.push(eq(users.status, "active"), notReported(viewer.id, "reel", reels.id));
    const base = (selection) => db(c).select(selection).from(reels).innerJoin(users, eq(users.id, reels.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, reels.mediaId));
    if (chronological) {
      if (cursor) conditions.push(or(lt(reels.createdAt, cursor.createdAt), and(eq(reels.createdAt, cursor.createdAt), lt(reels.id, cursor.id))));
      const rows = await base(columns).where(and(...conditions)).orderBy(desc(reels.createdAt), desc(reels.id)).limit(limit + 1);
      const page = rows.slice(0, limit), last = page[page.length - 1];
      return c.json({ items: await hydrate(c, page, viewer.id), nextCursor: rows.length > limit && last ? encodeCursor(last.createdAt, last.id) : null });
    }
    const result = await rotatingPage({ conditions, dateColumn: reels.createdAt, idColumn: reels.id, cursor: c.req.query("cursor"), previous: c.req.query("previous"), limit,
      fresh: personalized && c.req.query("fresh") === "1" ? 2 : false,
      explore: sql`(SELECT COUNT(*) FROM (SELECT 1 FROM reel_views rv WHERE rv.reel_id = ${reels.id} LIMIT 30)) < 30`,
      seenAt: (tier, cutoff, fresh) => {
        const viewed = sql`EXISTS (SELECT 1 FROM reel_views rv WHERE rv.reel_id = ${reels.id} AND rv.user_id = ${viewer.id} AND rv.viewed_at <= ${cutoff})`;
        return fresh ? freshCondition(viewer.id, "reel", reels.id, viewed, tier, cutoff, fresh) : tier ? viewed : sql`NOT ${viewed}`;
      },
      count: async (where) => Number((await base({ n: sql`count(*)` }).where(and(...where)))[0].n),
      anchors: async (where, size, offset) => {
        const total = base({ count: sql`count(*)` }).where(and(...where));
        return base({ id: reels.id, createdAt: reels.createdAt }).where(and(...where))
          .orderBy(desc(reels.createdAt), desc(reels.id)).limit(size)
          .offset(offset ?? sql`abs(random() % max(1, (${total})))`);
      },
      rows: async (where, size, offset) => base(columns).where(and(...where)).orderBy(desc(reels.createdAt), desc(reels.id)).limit(size).offset(offset),
    });
    let items = await hydrate(c, result.rows, viewer.id);
    if (personalized) items = await rankDiscovery(c, viewer.id, "reel", items, c.req.query("previous"), result.fresh);
    await recordFeedDelivery(c, viewer.id, "reel", items, result, !c.req.query("cursor"));
    return c.json({ items: items.map((item) => ({ ...item, feedUnseen: result.tier === 0 || result.fresh === 2 && result.tier === 1 })), nextCursor: result.nextCursor, nextHasUnseen: result.nextHasUnseen });
  }
  let authorIds;
  if (viewer) {
    const visible = await visibleAuthorIds(c, viewer.id);
    const candidates = [.../* @__PURE__ */ new Set([viewer.id, ...visible])];
    const blocked = await excludeBlocked(c, viewer.id, candidates);
    authorIds = candidates.filter((id2) => !blocked.has(id2));
  } else {
    const publicAuthors = await db(c).select({ id: users.id }).from(users).where(eq(users.isPrivate, false));
    authorIds = publicAuthors.map((row) => row.id);
  }
  if (authorIds.length === 0) return c.json({ items: [], nextCursor: null });
  const conditions = [publishedContent(reels), eq(media.status, "ready"), inArray(reels.userId, authorIds)];
  if (cursor) {
    conditions.push(
      or(lt(reels.createdAt, cursor.createdAt), and(eq(reels.createdAt, cursor.createdAt), lt(reels.id, cursor.id)))
    );
  }
  const rows = await db(c).select(columns).from(reels).innerJoin(users, eq(users.id, reels.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, reels.mediaId)).where(and(...conditions)).orderBy(desc(reels.createdAt), desc(reels.id)).limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return c.json({
    items: await hydrate(c, page, viewer?.id ?? null),
    nextCursor: rows.length > limit && last ? encodeCursor(last.createdAt, last.id) : null
  });
});
reelsRouter.get("/saved/me", requireAuth, async (c) => {
  const viewer = currentUser(c);
  const limit = Math.min(Math.max(parseInt(c.req.query("limit") || "60", 10) || 60, 1), 100);
  const rows = await db(c).select(columns).from(savedReels)
    .innerJoin(reels, eq(reels.id, savedReels.reelId))
    .innerJoin(users, eq(users.id, reels.userId))
    .innerJoin(userProfiles, eq(userProfiles.userId, users.id))
    .innerJoin(media, eq(media.id, reels.mediaId))
    .where(and(
      eq(savedReels.userId, viewer.id), publishedContent(reels),
      eq(media.status, "ready"), eq(users.status, "active"),
      or(eq(users.id, viewer.id), eq(users.isPrivate, false),
        sql`EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ${viewer.id} AND f.following_id = ${users.id})`),
      sql`NOT EXISTS (SELECT 1 FROM blocks b
        WHERE (b.blocker_id = ${viewer.id} AND b.blocked_id = ${users.id})
           OR (b.blocked_id = ${viewer.id} AND b.blocker_id = ${users.id}))`
    )).orderBy(desc(savedReels.createdAt), desc(reels.id)).limit(limit);
  return c.json({ items: await hydrate(c, rows, viewer.id) });
});
reelsRouter.get("/history", requireAuth, async (c) => {
  const viewer = currentUser(c);
  const visible = await visibleAuthorIds(c, viewer.id);
  const publicAuthors = await db(c).select({ id: users.id }).from(users).where(eq(users.isPrivate, false));
  const candidateIds = [.../* @__PURE__ */ new Set([...visible, ...publicAuthors.map((row) => row.id)])];
  const blocked = await excludeBlocked(c, viewer.id, candidateIds);
  const authorIds = candidateIds.filter((id2) => !blocked.has(id2));
  if (authorIds.length === 0) return c.json({ items: [] });
  const rows = await db(c).select({ ...columns, viewedAt: reelViews.viewedAt }).from(reelViews).innerJoin(reels, eq(reels.id, reelViews.reelId)).innerJoin(users, eq(users.id, reels.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, reels.mediaId)).where(
    and(
      eq(reelViews.userId, viewer.id),
      publishedContent(reels),
      eq(media.status, "ready"),
      inArray(reels.userId, authorIds)
    )
  ).orderBy(desc(reelViews.viewedAt)).limit(24);
  return c.json({ items: await hydrate(c, rows, viewer.id) });
});
reelsRouter.post("/", requireAuth, writeLimit3, async (c) => {
  const user = currentUser(c);
  const input = await parseOrThrow(createReelSchema, await jsonBody(c));
  if (input.musicId) throw badRequest("Music is only available on photo posts");
  await assertMediaOwnership(c, [input.mediaId], user.id);
  const asset = (await db(c).select().from(media).where(eq(media.id, input.mediaId)).limit(1))[0];
  if (!asset) throw badRequest("Upload the video first");
  if (asset.kind !== "video") throw badRequest("Reels must be video");
  if (asset.status !== "ready") throw badRequest("That video is still processing");
  const id2 = nextId();
  await db(c).insert(reels).values({
    id: id2,
    userId: user.id,
    mediaId: input.mediaId,
    caption: input.caption ?? "",
    audioTitle: input.audioTitle ?? null,
    musicId: null,
    createdAt: Date.now()
  });
  await notifyMentions(c, user.id, user.id, "reel", id2, input.caption);
  return c.json({ id: id2 }, 201);
});
reelsRouter.get("/:id{[0-9A-Z]{26}}", async (c) => {
  const viewer = c.get("user");
  const rows = await db(c).select(columns).from(reels).innerJoin(users, eq(users.id, reels.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, reels.mediaId)).where(and(eq(reels.id, c.req.param("id")), publishedContent(reels))).limit(1);
  const row = rows[0];
  if (!row) throw notFound("Reel not found");
  if (viewer && viewer.id !== row.authorId) {
    const allowed = await canViewOwnerContent(c, viewer.id, row.authorId);
    if (!allowed) throw notFound("Reel not found");
  }
  const [reel] = await hydrate(c, [row], viewer?.id ?? null);
  return c.json({ reel });
});
reelsRouter.delete("/:id{[0-9A-Z]{26}}", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select().from(reels).where(eq(reels.id, c.req.param("id"))).limit(1);
  if (!rows[0]) throw notFound("Reel not found");
  if (rows[0].userId !== user.id) throw forbidden("You can only delete your own reel");
  await db(c).update(reels).set({ deletedAt: Date.now() }).where(eq(reels.id, rows[0].id));
  return c.body(null, 204);
});
reelsRouter.post("/:id{[0-9A-Z]{26}}/view", requireAuth, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select({ userId: reels.userId }).from(reels).where(and(eq(reels.id, id2), publishedContent(reels))).limit(1);
  const reel = rows[0];
  if (!reel || !await canViewOwnerContent(c, user.id, reel.userId)) throw notFound("Reel not found");
  const now2 = Date.now();
  await c.env.DB.batch([
    c.env.DB.prepare("INSERT OR IGNORE INTO reel_views (reel_id,user_id,viewed_at) VALUES (?,?,?)").bind(id2, user.id, now2),
    c.env.DB.prepare("UPDATE reels SET view_count = view_count + changes() WHERE id = ?").bind(id2),
    c.env.DB.prepare("UPDATE reel_views SET viewed_at = ? WHERE reel_id = ? AND user_id = ?").bind(now2, id2, user.id)
  ]);
  const count = await c.env.DB.prepare("SELECT view_count FROM reels WHERE id = ?").bind(id2).first();
  return c.json({ ok: true, viewCount: Number(count?.view_count || 0) });
});
reelsRouter.post("/:id{[0-9A-Z]{26}}/like", requireAuth, writeLimit3, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select().from(reels).where(and(eq(reels.id, id2), publishedContent(reels))).limit(1);
  if (!rows[0]) throw notFound("Reel not found");
  const existing = await db(c).select().from(reelLikes).where(and(eq(reelLikes.reelId, id2), eq(reelLikes.userId, user.id))).limit(1);
  if (existing[0]) {
    await db(c).delete(reelLikes).where(and(eq(reelLikes.reelId, id2), eq(reelLikes.userId, user.id)));
    await removeNotification(c, rows[0].userId, `like:${id2}:${user.id}`);
    return c.json({ liked: false });
  }
  await db(c).insert(reelLikes).values({ reelId: id2, userId: user.id, createdAt: Date.now() });
  await notify(c, {
    userId: rows[0].userId,
    actorId: user.id,
    type: "like",
    entityType: "reel",
    entityId: id2,
    dedupeKey: `like:${id2}:${user.id}`
  });
  return c.json({ liked: true });
});
reelsRouter.post("/:id{[0-9A-Z]{26}}/save", requireAuth, writeLimit3, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select().from(reels).where(and(eq(reels.id, id2), publishedContent(reels))).limit(1);
  if (!rows[0]) throw notFound("Reel not found");
  const existing = await db(c).select().from(savedReels).where(and(eq(savedReels.reelId, id2), eq(savedReels.userId, user.id))).limit(1);
  if (existing[0]) {
    await db(c).delete(savedReels).where(and(eq(savedReels.reelId, id2), eq(savedReels.userId, user.id)));
    return c.json({ saved: false });
  }
  await db(c).insert(savedReels).values({ reelId: id2, userId: user.id, createdAt: Date.now() });
  return c.json({ saved: true });
});
reelsRouter.get("/:id{[0-9A-Z]{26}}/comments", async (c) => {
  const viewer = c.get("user");
  const id2 = c.req.param("id");
  const [reel] = await db(c).select({ userId: reels.userId }).from(reels).where(and(eq(reels.id, id2), publishedContent(reels))).limit(1);
  if (!reel || !await canViewOwnerContent(c, viewer?.id ?? null, reel.userId)) throw notFound("Reel not found");
  const likeCount = sql`(SELECT COUNT(*) FROM reel_comment_likes l WHERE l.comment_id = ${reelComments.id})`;
  const paging = commentPaging(c, reelComments.createdAt, reelComments.id, likeCount, false);
  const selectComments = () => db(c).select({
    id: reelComments.id,
    parentId: reelComments.parentId,
    body: reelComments.body,
    createdAt: reelComments.createdAt,
    authorId: users.id,
    likeCount,
    likedByMe: sql`EXISTS (SELECT 1 FROM reel_comment_likes l WHERE l.comment_id = ${reelComments.id} AND l.user_id = ${viewer?.id ?? null})`,

    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(reelComments).innerJoin(users, eq(users.id, reelComments.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id));
  const rows = await selectComments().where(and(eq(reelComments.reelId, id2), isNull(reelComments.deletedAt), paging.boundary)).orderBy(...paging.order).limit(101);
  const hasMore = rows.length > 100;
  if (hasMore) rows.pop();
  const oldest = rows[rows.length - 1];
  const focus = c.req.query("focus");
  if (!paging.cursor && /^[0-9A-Z]{26}$/.test(focus || "") && !rows.some(row => row.id === focus)) {
    const [match] = await selectComments().where(and(eq(reelComments.reelId, id2), eq(reelComments.id, focus), isNull(reelComments.deletedAt))).limit(1);
    if (match) rows.push(match);
  }
  const items = rows.map((row) => ({
    id: row.id,
    postId: id2,
    parentId: row.parentId,
    body: row.body,
    createdAt: new Date(row.createdAt).toISOString(),
    author: authorFrom(row),
    likeCount: Number(row.likeCount),
    likedByMe: Boolean(row.likedByMe),
    isMine: viewer?.id === row.authorId
  }));
  return c.json({ items: paging.defaultOrder ? items.reverse() : items, nextCursor: hasMore && oldest ? paging.next(oldest) : null });
});
reelsRouter.post("/:id{[0-9A-Z]{26}}/comments", requireAuth, writeLimit3, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select().from(reels).where(and(eq(reels.id, id2), publishedContent(reels))).limit(1);
  if (!rows[0] || !await canViewOwnerContent(c, user.id, rows[0].userId)) throw notFound("Reel not found");
  const input = await parseOrThrow(createCommentSchema, await jsonBody(c));
  if (input.parentId) {
    const [parent] = await db(c).select({ id: reelComments.id }).from(reelComments)
      .where(and(eq(reelComments.id, input.parentId), eq(reelComments.reelId, id2), isNull(reelComments.deletedAt))).limit(1);
    if (!parent) throw badRequest("That comment does not belong to this reel");
  }
  const commentId = nextId();
  await db(c).insert(reelComments).values({
    id: commentId,
    reelId: id2,
    userId: user.id,
    body: input.body,
    parentId: input.parentId ?? null,
    createdAt: Date.now()
  });
  const commentCount = await refreshCommentCount(c, "reel", id2);
  await notify(c, {
    userId: rows[0].userId,
    actorId: user.id,
    type: "comment",
    entityType: "reel",
    entityId: id2,
    preview: input.body.slice(0, 120),
    dedupeKey: `comment:${commentId}`
  });
  await notifyMentions(c, user.id, rows[0].userId, "reel", id2, input.body, "public", commentId);
  const [identity] = await db(c).select({ isVerified: users.isVerified, badgeColor: users.verificationColor }).from(users).where(eq(users.id, user.id)).limit(1);
  return c.json({ id: commentId, commentCount, comment: { id: commentId, body: input.body, parentId: input.parentId ?? null, author: { id: user.id, username: user.username, fullName: user.fullName, avatarUrl: avatarUrl(user.avatarMediaId), ...identity, isVerified: !!identity?.isVerified }, isMine: true, createdAt: new Date().toISOString() } }, 201);
});
for (const method of ["PATCH", "DELETE"]) {
  reelsRouter.on(method, "/:id{[0-9A-Z]{26}}/comments/:commentId", requireAuth, writeLimit3, async (c) => {
    const viewer = currentUser(c), reelId = c.req.param("id"), commentId = c.req.param("commentId");
    const [row] = await db(c).select({ author: reelComments.userId, owner: reels.userId }).from(reelComments)
      .innerJoin(reels, eq(reels.id, reelComments.reelId)).where(and(eq(reelComments.id, commentId), eq(reels.id, reelId), isNull(reelComments.deletedAt), publishedContent(reels))).limit(1);
    if (!row || !await canViewOwnerContent(c, viewer.id, row.owner)) throw notFound("Comment not found");
    if (row.author !== viewer.id) throw forbidden("Only the comment author can change it");
    const change = method === "PATCH" ? { body: parseOrThrow(createCommentSchema, await jsonBody(c)).body } : { deletedAt: Date.now() };
    await db(c).update(reelComments).set(change).where(and(eq(reelComments.id, commentId), eq(reelComments.userId, viewer.id), isNull(reelComments.deletedAt)));
    return c.json(method === "PATCH" ? { id: commentId, body: change.body } : { ok: true, commentCount: await refreshCommentCount(c, "reel", reelId) });
  });
}
for (const method of ["POST", "DELETE"]) {
  reelsRouter.on(method, "/:id{[0-9A-Z]{26}}/comments/:commentId/like", requireAuth, writeLimit3, async (c) => {
    const viewer = currentUser(c), reelId = c.req.param("id"), commentId = c.req.param("commentId");
    const [row] = await db(c).select({ owner: reels.userId }).from(reelComments)
      .innerJoin(reels, eq(reels.id, reelComments.reelId)).where(and(eq(reelComments.id, commentId), eq(reels.id, reelId), isNull(reelComments.deletedAt), publishedContent(reels))).limit(1);
    if (!row || !await canViewOwnerContent(c, viewer.id, row.owner)) throw notFound("Comment not found");
    const raw = c.env.DB;
    const statements = [
      method === "POST"
        ? raw.prepare("INSERT INTO reel_comment_likes(comment_id,user_id,created_at) VALUES (?,?,?) ON CONFLICT(comment_id,user_id) DO NOTHING").bind(commentId, viewer.id, Date.now())
        : raw.prepare("DELETE FROM reel_comment_likes WHERE comment_id = ? AND user_id = ?").bind(commentId, viewer.id),
      raw.prepare("SELECT COUNT(*) AS n FROM reel_comment_likes WHERE comment_id = ?").bind(commentId)
    ];
    const [, result] = await raw.batch(statements);
    return c.json({ liked: method === "POST", likeCount: Number(result.results[0].n) });
  });
}
reelsRouter.get("/user/:username", async (c) => {
  const viewer = c.get("user");
  const username = c.req.param("username").toLowerCase();
  const owner = (await db(c).select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1))[0];
  if (!owner) throw notFound("Profile not found");
  if (viewer && viewer.id !== owner.id) {
    const allowed = await canViewOwnerContent(c, viewer.id, owner.id);
    if (!allowed) return c.json({ items: [] });
  }
  const rows = await db(c).select(columns).from(reels).innerJoin(users, eq(users.id, reels.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, reels.mediaId)).where(and(eq(reels.userId, owner.id), publishedContent(reels))).orderBy(desc(reels.createdAt)).limit(60);
  return c.json({ items: await hydrate(c, rows, viewer?.id ?? null) });
});

// src/routes/conversations.ts
var conversationsRouter = new Hono3();
var writeLimit4 = rateLimit({ bucket: "message", limit: 120, windowMs: 60 * 1e3 });
conversationsRouter.use("*", requireAuth);
conversationsRouter.use("*",async(c,next)=>{await next();c.header("Cache-Control","private, no-store");});
var participantColumns = {
  userId: users.id,
  username: users.username,
  fullName: users.fullName,
  avatarMediaId: userProfiles.avatarMediaId,
  isVerified: users.isVerified,
  verificationColor: users.verificationColor,
  lastReadAt: conversationParticipants.lastReadAt
};
conversationsRouter.get("/", async (c) => {
  const user = currentUser(c);
  const mineRequest = db(c).select({
    conversationId: conversationParticipants.conversationId,
    unreadCount: conversationParticipants.unreadCount,
    isMuted: conversationParticipants.isMuted,
    lastReadAt: conversationParticipants.lastReadAt,
    avatarUrl: sql`conversations.avatar_url`,
    description: sql`conversations.description`,
    isVerified: sql`conversations.is_verified`,
    pinned: sql`EXISTS(SELECT 1 FROM conversation_prefs cp WHERE cp.user_id=${user.id} AND cp.conversation_id=conversations.id AND cp.pinned=1)`,
    lastMessageAt: conversations.lastMessageAt,
    isGroup: conversations.isGroup,
    title: conversations.title
  }).from(conversationParticipants).innerJoin(conversations, eq(conversations.id, conversationParticipants.conversationId)).where(eq(conversationParticipants.userId, user.id)).orderBy(desc(conversations.lastMessageAt)).limit(50);
  const invitationsRequest = c.env.DB.prepare(`SELECT g.id,g.title,g.is_verified AS isVerified,g.avatar_url AS avatarUrl,u.username FROM group_requests r
    JOIN conversations g ON g.id=r.conversation_id JOIN users u ON u.id=r.invited_by
    WHERE r.user_id=? AND g.is_group=1 ORDER BY r.created_at DESC LIMIT 50`).bind(user.id).all();
  const [mine, { results: invitations }] = await Promise.all([mineRequest, invitationsRequest]);
  if (mine.length === 0) return c.json({ items: [],invitations });
  const ids = mine.map((row) => row.conversationId);
  const othersRequest = db(c).select({ conversationId: conversationParticipants.conversationId, ...participantColumns }).from(conversationParticipants).innerJoin(users, eq(users.id, conversationParticipants.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(inArray(conversationParticipants.conversationId, ids), ne(conversationParticipants.userId, user.id), eq(users.status, "active")));
  // One indexed lookup per conversation; a busy group cannot crowd out quieter rows.
  const lastMessagesRequest = c.env.DB.prepare(`SELECT g.id AS conversationId,m.id,m.body,m.created_at AS createdAt,
    m.sender_id AS senderId,u.username AS senderName FROM conversations g
    JOIN messages m ON m.id=(SELECT id FROM messages WHERE conversation_id=g.id AND deleted_at IS NULL ORDER BY created_at DESC,id DESC LIMIT 1)
    LEFT JOIN users u ON u.id=m.sender_id WHERE g.id IN (${ids.map(()=>"?")})`).bind(...ids).all();
  const [others, { results: lastMessages }] = await Promise.all([othersRequest, lastMessagesRequest]);
  const lastByConversation = /* @__PURE__ */ new Map();
  for (const row of lastMessages) {
    if (!lastByConversation.has(row.conversationId)) lastByConversation.set(row.conversationId, row);
  }
  const items = mine.map((row) => {
    const last = lastByConversation.get(row.conversationId) ?? null;
    return {
      id: row.conversationId,
      isGroup: row.isGroup,
      isVerified: !!row.isGroup && !!row.isVerified,
      avatarUrl: row.avatarUrl, description: row.description, pinned: !!row.pinned,
      title: row.title ?? (!row.isGroup && !others.some(p => p.conversationId === row.conversationId) ? "Deleted or inactive account" : null),
      avatarSelf: row.isGroup && !row.avatarUrl ? {id:user.id, username:user.username, avatarUrl:avatarUrl(user.avatarMediaId)} : undefined,
      participants: others.filter((p) => p.conversationId === row.conversationId).map((p) => authorFrom({ ...p, authorId: p.userId })),
      lastMessage: last ? {
        body: last.body,
        createdAt: new Date(last.createdAt).toISOString(),
        senderName: last.senderName, senderId: last.senderId
      } : null,
      unreadCount: row.unreadCount,
      isMuted: row.isMuted,
      updatedAt: new Date(row.lastMessageAt ?? Date.now()).toISOString()
    };
  });
  return c.json({ items,invitations });
});
conversationsRouter.post("/", writeLimit4, async (c) => {
  const user = currentUser(c);
  const input = await parseOrThrow(startConversationSchema, await jsonBody(c));
  if (input.userId === user.id) throw badRequest("You cannot message yourself");
  if (await isBlocked(c, user.id, input.userId)) throw forbidden("You cannot message this account");
  const target = await db(c).select({ id: users.id }).from(users).where(and(eq(users.id, input.userId), eq(users.status, "active"))).limit(1);
  if (!target[0]) throw notFound("Account not found");
  const myConversations = await db(c).select({ conversationId: conversationParticipants.conversationId }).from(conversationParticipants).innerJoin(conversations, eq(conversations.id, conversationParticipants.conversationId)).where(and(eq(conversationParticipants.userId, user.id), eq(conversations.isGroup, false)));
  if (myConversations.length > 0) {
    const ids = myConversations.map((row) => row.conversationId);
    const parts = await db(c).select({
      conversationId: conversationParticipants.conversationId,
      userId: conversationParticipants.userId
    }).from(conversationParticipants).where(inArray(conversationParticipants.conversationId, ids));
    const byConversation = /* @__PURE__ */ new Map();
    for (const part of parts) {
      const list = byConversation.get(part.conversationId) ?? [];
      list.push(part.userId);
      byConversation.set(part.conversationId, list);
    }
    for (const [conversationId, members] of byConversation) {
      if (members.length === 2 && members.includes(input.userId) && members.includes(user.id)) {
        return c.json({ id: conversationId, created: false });
      }
    }
  }
  const id2 = nextId();
  const now2 = Date.now();
  await db(c).insert(conversations).values({ id: id2, isGroup: false, createdBy: user.id, createdAt: now2, lastMessageAt: now2 });
  await db(c).insert(conversationParticipants).values([
    { conversationId: id2, userId: user.id, joinedAt: now2, lastReadAt: now2, unreadCount: 0 },
    { conversationId: id2, userId: input.userId, joinedAt: now2, lastReadAt: null, unreadCount: 0 }
  ]);
  return c.json({ id: id2, created: true }, 201);
});
async function assertMember(c, conversationId, userId) {
  const rows = await db(c).select({ userId: conversationParticipants.userId }).from(conversationParticipants).where(
    and(
      eq(conversationParticipants.conversationId, conversationId),
      eq(conversationParticipants.userId, userId)
    )
  ).limit(1);
  if (!rows[0]) throw notFound("Conversation not found");
}
__name(assertMember, "assertMember");

/* --- ALIX presence + message receipts ----------------------------- */
var PRESENCE_STALE_MS = 90 * 1e3;
function presenceVisible(visibility, connected) {
  return visibility === "everyone" || visibility === "followers" && connected;
}
async function alixPresenceMap(c, viewerId, ids) {
  const unique = [...new Set(ids.filter((id) => id && id !== viewerId))];
  const out = {};
  if (unique.length === 0) return out;
  const ph = unique.map(() => "?").join(",");
  const rows = await c.env.DB.prepare(
    `SELECT u.id,
            COALESCE(s.show_online, 'everyone') AS show_online,
            COALESCE(s.show_last_seen, 'everyone') AS show_last_seen,
            p.status, p.last_seen_at,
            EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.following_id = u.id) AS follows_target,
            EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = u.id AND f.following_id = ?) AS target_follows
     FROM users u
     LEFT JOIN user_settings s ON s.user_id = u.id
     LEFT JOIN user_presence p ON p.user_id = u.id
     WHERE u.id IN (` + ph + `)`
  ).bind(viewerId, viewerId, ...unique).all();
  for (const row of rows.results || []) {
    const connected = Boolean(row.follows_target) || Boolean(row.target_follows);
    const fresh = row.status === "online" && row.last_seen_at && Date.now() - row.last_seen_at < PRESENCE_STALE_MS;
    const online = presenceVisible(row.show_online, connected) && fresh;
    const lastSeenAt = presenceVisible(row.show_last_seen, connected) && row.last_seen_at
      ? new Date(row.last_seen_at).toISOString()
      : null;
    out[row.id] = { online: Boolean(online), lastSeenAt };
  }
  return out;
}


function storyReactionPreview(body) {
  const text = String(body || "").trim();
  if (text.length > 32 || !/^[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}‍️0-9#*⃣]+$/u.test(text)) return null;
  return /[\p{Extended_Pictographic}\p{Regional_Indicator}⃣]/u.test(text) ? text : null;
}
async function alixPublish(env, userIds, event) {
  const unique = [...new Set((userIds || []).filter(Boolean))];
  await Promise.all(unique.map(async (userId) => {
    try {
      const stub = env.PRESENCE.get(env.PRESENCE.idFromName(userId));
      await stub.fetch("https://presence.internal/push", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(event)
      });
    } catch (err) {
      console.error("alix_publish_failed", userId, err && err.message);
    }
  }));
}
async function alixConversationPeers(c, conversationId, exceptUserId) {
  const rows = await c.env.DB.prepare(
    "SELECT user_id FROM conversation_participants WHERE conversation_id = ? AND user_id != ?"
  ).bind(conversationId, exceptUserId).all();
  return (rows.results || []).map((row) => row.user_id);
}
// Check at insertion time so a block committed after a request started still wins.
const directMessageGate = `EXISTS (
  SELECT 1 FROM conversation_participants p JOIN users u ON u.id = p.user_id AND u.status = 'active'
  WHERE p.conversation_id = ? AND p.user_id <> ? AND NOT EXISTS (
    SELECT 1 FROM blocks b WHERE
      (b.blocker_id = ? AND b.blocked_id = p.user_id) OR
      (b.blocker_id = p.user_id AND b.blocked_id = ?)
  )
)`;
async function directSendError(c, conversationId, userId) {
  const peer = await c.env.DB.prepare(
    "SELECT p.user_id AS id FROM conversation_participants p JOIN users u ON u.id=p.user_id WHERE p.conversation_id=? AND p.user_id<>? AND u.status='active' LIMIT 1"
  ).bind(conversationId,userId).first();
  return !peer ? forbidden("This account is no longer available to message") :
    forbidden("Messaging is unavailable for this contact");
}
conversationsRouter.get("/:id{[0-9A-Z]{26}}", async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await assertMember(c, id2, user.id);
  const rows = await db(c).select({ id: conversations.id, avatarUrl: sql`conversations.avatar_url`, isGroup: conversations.isGroup, isVerified: sql`conversations.is_verified`, title: conversations.title }).from(conversations).where(eq(conversations.id, id2)).limit(1);
  if (!rows[0]) throw notFound("Conversation not found");
  const parts = await db(c).select(participantColumns).from(conversationParticipants).innerJoin(users, eq(users.id, conversationParticipants.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(eq(conversationParticipants.conversationId, id2), eq(users.status, "active")));
  const peer = !rows[0].isGroup && parts.find(p => p.userId !== user.id);
  const blockRows = peer ? (await c.env.DB.prepare(
    "SELECT blocker_id FROM blocks WHERE (blocker_id=?1 AND blocked_id=?2) OR (blocker_id=?2 AND blocked_id=?1)"
  ).bind(user.id, peer.userId).all()).results : [];
  const presenceMap = blockRows.length ? {} : await alixPresenceMap(c, user.id, parts.map((p) => p.userId));
  return c.json({
    conversation: {
      id: rows[0].id,
      avatarUrl: rows[0].avatarUrl, isGroup: rows[0].isGroup,
      isVerified: !!rows[0].isGroup && !!rows[0].isVerified,
      title: rows[0].title,
      canSend: Boolean(rows[0].isGroup || (peer && !blockRows.length)),
      blockedByMe: blockRows.some(row => row.blocker_id === user.id),
      participants: parts.map((p) => ({
        ...authorFrom({ ...p, authorId: p.userId }),
        // lets the client show "Seen" under its last outgoing message
        lastReadAt: p.lastReadAt ? new Date(p.lastReadAt).toISOString() : null,
        presence: presenceMap[p.userId] ?? { online: false, lastSeenAt: null }
      }))
    }
  });
});
conversationsRouter.get("/:id{[0-9A-Z]{26}}/messages", async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await assertMember(c, id2, user.id);
  const limit = clampLimit(Number(c.req.query("limit") ?? 30));
  const cursor = decodeCursor(c.req.query("cursor"));
  const conditions = [eq(messages.conversationId, id2), isNull(messages.deletedAt)];
  const query=c.req.query("q")?.trim().slice(0,120);
  if(query) conditions.push(sql`instr(lower(messages.body),lower(${query}))>0 AND NOT EXISTS(SELECT 1 FROM message_deletions d WHERE d.message_id=messages.id AND d.user_id=${user.id})`);
  if (cursor) {
    conditions.push(
      or(lt(messages.createdAt, cursor.createdAt), and(eq(messages.createdAt, cursor.createdAt), lt(messages.id, cursor.id)))
    );
  }
  const rows = await db(c).select({
    id: messages.id,
    body: messages.body,
    senderId: messages.senderId,
    announcement: sql`messages.announcement`, storyId: messages.storyId,
    clientId: messages.clientId,
    createdAt: messages.createdAt
  }).from(messages).where(and(...conditions)).orderBy(desc(messages.createdAt), desc(messages.id)).limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  const storyIds = [...new Set(page.map((row) => row.storyId).filter((id3) => Boolean(id3)))];
  const storyMap = await storiesForMessages(c, storyIds, user.id);
  const ownIds = page.filter((row) => row.senderId === user.id).map((row) => row.id);
  const receipts = {};
  if (ownIds.length > 0) {
    const receiptRows = await c.env.DB.prepare(
      `SELECT r.message_id, r.user_id, r.delivered_at, r.read_at
       FROM message_receipts r
       JOIN user_settings s ON s.user_id = r.user_id AND COALESCE(s.read_receipts, 1) = 1
       WHERE r.message_id IN (` + ownIds.map(() => "?").join(",") + `)`
    ).bind(...ownIds).all();
    for (const receipt of receiptRows.results || []) {
      const entry = receipts[receipt.message_id] ?? { delivered: [], read: [] };
      if (receipt.delivered_at) entry.delivered.push(receipt.user_id);
      if (receipt.read_at) entry.read.push(receipt.user_id);
      receipts[receipt.message_id] = entry;
    }
  }
  const peerReads = await c.env.DB.prepare(
    `SELECT p.last_read_at FROM conversation_participants p
     JOIN user_settings s ON s.user_id = p.user_id AND COALESCE(s.read_receipts, 1) = 1
     WHERE p.conversation_id = ? AND p.user_id != ? AND p.last_read_at IS NOT NULL`
  ).bind(id2, user.id).all();
  const readCutoff = (peerReads.results || []).reduce((max, row) => Math.max(max, row.last_read_at || 0), 0);
  return c.json({
    items: page.reverse().map((row) => {
      const mine = row.senderId === user.id;
      const receipt = receipts[row.id] ?? { delivered: [], read: [] };
      const read = mine && (receipt.read.length > 0 || row.createdAt <= readCutoff);
      const delivered = mine && receipt.delivered.length > 0;
      return {
        id: row.id,
        body: row.body,
        senderId: row.senderId,
        announcement: !!row.announcement, isMine: mine,
        clientId: mine ? row.clientId : undefined,
        story: row.storyId ? storyMap.get(row.storyId) ?? null : null,
        createdAt: new Date(row.createdAt).toISOString(),
        status: mine ? read ? "read" : delivered ? "delivered" : "sent" : "sent",
        deliveredTo: mine ? receipt.delivered : [],
        readTo: mine ? receipt.read : []
      };
    }),
    nextCursor: rows.length > limit && last ? encodeCursor(last.createdAt, last.id) : null
  });
});
conversationsRouter.post("/:id{[0-9A-Z]{26}}/messages", writeLimit4, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await assertMember(c, id2, user.id);
  const input = await parseOrThrow(sendMessageSchema, await jsonBody(c));
  const group = await c.env.DB.prepare("SELECT is_group FROM conversations WHERE id=?").bind(id2).first();
  if(group?.is_group) {
    const {can}=await groupAccess(c,id2,user.id);
    if(input.announcement ? !can.announce : !can.send) throw forbidden("Sending is restricted by group settings");
  } else if(input.announcement) throw badRequest("Announcements require a group");
  let storyReplyOwner = null;
  if (input.storyId) {
    const story = await getStory(c, input.storyId);
    if (!story || story.expiresAt <= Date.now() || !await storyVisible(c, user.id, story)) throw notFound("Story not found");
    if (input.storyReply) {
      const peers = await alixConversationPeers(c, id2, user.id);
      if (peers.length !== 1 || peers[0] !== story.authorId) throw forbidden("Reply must go to the story author");
      storyReplyOwner = story.authorId;
    }
  }
  if ((input.storyReply && !storyReplyOwner) || (input.storyReaction && !storyReplyOwner) || (input.storyAttachmentId && !storyReplyOwner)) throw badRequest("Invalid story reply");
  const attachmentId = input.storyAttachmentId ?? null;
  if (attachmentId) {
    const attachment = await c.env.DB.prepare("SELECT id FROM chat_attachments WHERE id = ? AND user_id = ? AND conversation_id = ? AND ((kind = 'image' AND mime IN ('image/gif', 'image/png', 'image/webp', 'image/jpeg')) OR (kind = 'audio' AND mime IN ('audio/webm', 'audio/mp4')))").bind(attachmentId, user.id, id2).first();
    if (!attachment) throw badRequest("Invalid story reply attachment");
  }
  const now2 = Date.now();
  const messageId = nextId();
  // A retried clientId must not move the conversation or notify peers twice.
  // Keep the insert and its counters in one D1 transaction.
  const database = c.env.DB;
  const direct = !group?.is_group;
  const guards = [];
  const params = [messageId, id2, user.id, input.body ?? "", input.storyId ?? null, input.clientId ?? null, now2];
  if (attachmentId) {
    guards.push("EXISTS (SELECT 1 FROM chat_attachments WHERE id = ? AND message_id IS NULL)");
    params.push(attachmentId);
  }
  if (direct) {
    guards.push(directMessageGate);
    params.push(id2, user.id, user.id, user.id);
  }
  const insertMessage = database.prepare(
    `INSERT INTO messages (id, conversation_id, sender_id, body, story_id, client_id, created_at)
     SELECT ?, ?, ?, ?, ?, ?, ? WHERE ${guards.join(" AND ") || "1"}
     ON CONFLICT(conversation_id, client_id) DO NOTHING`
  ).bind(...params);
  const [insert] = await database.batch([
    insertMessage,
    ...(input.announcement?[database.prepare("UPDATE messages SET announcement=1 WHERE id=?").bind(messageId)]:[]),
    ...(attachmentId ? [database.prepare("UPDATE chat_attachments SET message_id = ? WHERE id = ? AND EXISTS (SELECT 1 FROM messages WHERE id = ?)").bind(messageId, attachmentId, messageId)] : []),
    database.prepare(
      `UPDATE conversations SET last_message_at = MAX(COALESCE(last_message_at, 0), ?)
       WHERE id = ? AND EXISTS (SELECT 1 FROM messages WHERE id = ?)`
    ).bind(now2, id2, messageId),
    database.prepare(
      `UPDATE conversation_participants SET unread_count = unread_count + 1
       WHERE conversation_id = ? AND user_id != ? AND EXISTS (SELECT 1 FROM messages WHERE id = ?)`
    ).bind(id2, user.id, messageId)
  ]);
  if (!insert.meta.changes) {
    if (direct && !(await database.prepare("SELECT 1 WHERE " + directMessageGate).bind(id2, user.id, user.id, user.id).first())) {
      throw await directSendError(c, id2, user.id);
    }
    if (!input.clientId) throw conflict("Attachment already sent");
    const prior = await database.prepare(
      `SELECT id, created_at, body, story_id, (SELECT id FROM chat_attachments WHERE message_id = messages.id LIMIT 1) AS attachment_id FROM messages
       WHERE conversation_id = ? AND sender_id = ? AND client_id = ? AND deleted_at IS NULL`
    ).bind(id2, user.id, input.clientId).first();
    if (!prior || prior.body !== (input.body ?? "") || prior.story_id !== (input.storyId ?? null) || (attachmentId && prior.attachment_id !== attachmentId)) {
      throw conflict("Message identifier already used");
    }
    return c.json({ id: prior.id, createdAt: new Date(prior.created_at).toISOString() });
  }
  const peers = await alixConversationPeers(c, id2, user.id);
  c.executionCtx.waitUntil(alixPublish(c.env, peers, {
    type: "message",
    conversationId: id2,
    messageId,
    senderId: user.id,
    body: input.body ?? "",
    plainText: Boolean(input.body && !input.storyId && !input.announcement && !attachmentId),
    createdAt: new Date(now2).toISOString()
  }));
  const mentionSet = group?.is_group ? new Set(mentionNames(input.body)) : new Set();
  if (mentionSet.size && peers.length) {
    const recipientRows = await c.env.DB.prepare(
      `SELECT id, username FROM users WHERE id IN (${peers.map(() => "?").join(",")})`
    ).bind(...peers).all();
    c.executionCtx.waitUntil(Promise.all((recipientRows.results || []).map(recipient =>
      sendWebPush(c.env, [recipient.id], { kind: "message", id: id2,
        category: mentionSet.has(recipient.username.toLowerCase()) ? "group_mention" : "message" }, id2))));
  } else {
    c.executionCtx.waitUntil(sendWebPush(c.env, peers, { kind: "message", id: id2, category: storyReplyOwner ? "story_reply" : "message" }, id2));
  }
  if(group?.is_group) emitCommunity(c,"conversation",id2,input.announcement?"New announcement":"New message",{message:true,mentions:mentionNames(input.body)});
  if (storyReplyOwner && input.storyReaction) await notify(c, {
    userId: storyReplyOwner, actorId: user.id, type: "story_reaction",
    entityType: "conversation", entityId: id2, dedupeKey: "story-reaction:" + messageId,
    preview: storyReactionPreview(input.body)
  });
  return c.json({ id: messageId, createdAt: new Date(now2).toISOString() }, 201);
});
// Reactions are stored by the chat sidecar. Verify the committed reaction and
// current membership before creating a notification; never include message text.
conversationsRouter.post("/:id{[0-9A-Z]{26}}/reaction-notification", writeLimit4, async (c) => {
  const user = currentUser(c), conversationId = c.req.param("id");
  await assertMember(c, conversationId, user.id);
  const body = await jsonBody(c);
  const messageId = typeof body.messageId === "string" && /^[0-9A-Z]{26}$/.test(body.messageId) ? body.messageId : "";
  if (!messageId) throw badRequest("Invalid message");
  const row = await c.env.DB.prepare(`SELECT m.sender_id, p.is_muted, r.emoji
    FROM messages m JOIN conversation_participants p ON p.conversation_id=m.conversation_id AND p.user_id=m.sender_id
    LEFT JOIN message_reactions r ON r.message_id=m.id AND r.user_id=?
    WHERE m.id=? AND m.conversation_id=? AND m.deleted_at IS NULL`).bind(user.id, messageId, conversationId).first();
  if (!row || row.sender_id === user.id) return c.json({ ok: true });
  const key = `message_reaction:${messageId}:${user.id}`;
  if (!row.emoji) { await removeNotification(c, row.sender_id, key); return c.json({ ok: true }); }
  if (row.is_muted) return c.json({ ok: true });
  const emoji = storyReactionPreview(row.emoji);
  if (!emoji) return c.json({ ok: true });
  await c.env.DB.prepare("UPDATE notifications SET preview=? WHERE user_id=? AND dedupe_key=?").bind(emoji, row.sender_id, key).run();
  await notify(c, { userId: row.sender_id, actorId: user.id, type: "message_reaction", entityType: "conversation", entityId: conversationId, preview: emoji, dedupeKey: key });
  return c.json({ ok: true });
});
conversationsRouter.post("/:id{[0-9A-Z]{26}}/delivered", writeLimit4, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await assertMember(c, id2, user.id);
  const body = await c.req.json().catch(() => ({}));
  const ids = Array.isArray(body.messageIds) ? body.messageIds.filter((value) => typeof value === "string").slice(0, 100) : [];
  if (ids.length === 0) return c.json({ ok: true, updated: 0 });
  const nowMs = Date.now();
  const ph = ids.map(() => "?").join(",");
  await c.env.DB.prepare(
    `INSERT INTO message_receipts (message_id, user_id, delivered_at)
     SELECT m.id, ?, ? FROM messages m
     WHERE m.id IN (` + ph + `) AND m.conversation_id = ? AND m.sender_id != ?
     ON CONFLICT(message_id, user_id) DO UPDATE SET delivered_at = COALESCE(message_receipts.delivered_at, excluded.delivered_at)`
  ).bind(user.id, nowMs, ...ids, id2, user.id).run();
  const senderRows = await c.env.DB.prepare(
    `SELECT DISTINCT m.sender_id FROM messages m WHERE m.id IN (` + ph + `) AND m.conversation_id = ? AND m.sender_id != ?`
  ).bind(...ids, id2, user.id).all();
  await alixPublish(c.env, (senderRows.results || []).map((row) => row.sender_id), {
    type: "delivered",
    conversationId: id2,
    userId: user.id,
    messageIds: ids,
    deliveredAt: nowMs
  });
  return c.json({ ok: true, updated: ids.length });
});
conversationsRouter.post("/:id{[0-9A-Z]{26}}/read", writeLimit4, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await assertMember(c, id2, user.id);
  const nowMs = Date.now();
  const privacy = await c.env.DB.prepare("SELECT COALESCE(read_receipts, 1) AS read_receipts FROM user_settings WHERE user_id = ?").bind(user.id).first();
  if (!privacy || privacy.read_receipts) {
    await c.env.DB.prepare(
      `INSERT INTO message_receipts (message_id, user_id, delivered_at, read_at)
       SELECT m.id, ?, ?, ? FROM messages m
       WHERE m.conversation_id = ? AND m.sender_id != ? AND m.deleted_at IS NULL
       ON CONFLICT(message_id, user_id) DO UPDATE SET
         delivered_at = COALESCE(message_receipts.delivered_at, excluded.delivered_at),
         read_at = COALESCE(message_receipts.read_at, excluded.read_at)`
    ).bind(user.id, nowMs, nowMs, id2, user.id).run();
  }
  await db(c).update(conversationParticipants).set({ unreadCount: 0, lastReadAt: nowMs }).where(and(eq(conversationParticipants.conversationId, id2), eq(conversationParticipants.userId, user.id)));
  if (!privacy || privacy.read_receipts) {
    const readPeers = await alixConversationPeers(c, id2, user.id);
    await alixPublish(c.env, readPeers, {
      type: "read",
      conversationId: id2,
      userId: user.id,
      readAt: nowMs
    });
  }
  return c.body(null, 204);
});

// src/routes/search.ts
var searchRouter = new Hono3();
searchRouter.get("/", optionalAuth, rateLimit({ bucket: "search", limit: 120, windowMs: 60 * 1e3 }), async (c) => {
  const viewer = c.get("user");
  const query = parseOrThrow(searchQuerySchema, {
    q: c.req.query("q") ?? "",
    type: c.req.query("type") ?? void 0,
    limit: c.req.query("limit") ?? void 0
  });
  const term = query.q.trim();
  if (term.length === 0) {
    return c.json({ users: [], posts: [], reels: [], nextCursor: null });
  }
  const pattern = `%${term.replace(/[%_]/g, "")}%`;
  const prefix = `${term.replace(/[%_]/g, "")}%`;
  const userTerm = term.toLowerCase().replace(/^@/, "");
  let foundUsers = [];
  if (userTerm && (query.type === "all" || query.type === "users")) {
    const rows = await db(c).select({
      id: users.id,
      username: users.username,
      fullName: users.fullName,
      avatarMediaId: userProfiles.avatarMediaId,
      isPrivate: users.isPrivate,
      isVerified: users.isVerified,
      verificationColor: users.verificationColor,
      followersCount: users.followersCount
    }).from(users).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(eq(users.status, "active"), sql`(instr(lower(${users.username}), ${userTerm}) > 0 OR instr(lower(${users.fullName}), ${userTerm}) > 0)`))
      .orderBy(sql`CASE WHEN lower(${users.username}) = ${userTerm} THEN 0 WHEN instr(lower(${users.username}), ${userTerm}) = 1 THEN 1 ELSE 2 END`, desc(users.followersCount), users.username).limit(50);
    const blocked = await excludeBlocked(c, viewer?.id ?? null, rows.map((r) => r.id));
    const matching = rows.filter(r => !blocked.has(r.id));
    foundUsers = matching.slice(0, query.limit).map((r) => ({
      id: r.id,
      username: r.username,
      fullName: r.fullName,
      avatarUrl: avatarUrl(r.avatarMediaId),
      isPrivate: Boolean(r.isPrivate),
      isVerified: Boolean(r.isVerified),
      badgeColor: r.verificationColor ?? "blue",
      followersCount: r.followersCount
    }));
  }
  let foundPosts = [];
  if (query.type === "all" || query.type === "posts") {
    const authorIds = foundUsers.map((u) => u.id);
    const result = await listPosts(c, viewer?.id ?? null, {
      authorIds: authorIds.length ? authorIds : void 0,
      cursor: query.cursor,
      limit: query.limit
    });
    foundPosts = result.items.filter((p) => p.caption.toLowerCase().includes(term.toLowerCase()));
  }
  let foundReels = [];
  if (query.type === "all" || query.type === "reels") {
    let reelAuthorIds = [];
    if (viewer) {
      const visible = await visibleAuthorIds(c, viewer.id);
      const publicAuthors = await db(c).select({ id: users.id }).from(users).where(eq(users.isPrivate, false));
      const candidateIds = [.../* @__PURE__ */ new Set([...visible, ...publicAuthors.map((row) => row.id)])];
      const blocked = await excludeBlocked(c, viewer.id, candidateIds);
      reelAuthorIds = candidateIds.filter((id2) => !blocked.has(id2));
    } else {
      const publicAuthors = await db(c).select({ id: users.id }).from(users).where(eq(users.isPrivate, false));
      reelAuthorIds = publicAuthors.map((row) => row.id);
    }
    if (reelAuthorIds.length) {
      const rows = await db(c).select({
        id: reels.id,
        caption: reels.caption,
        audioTitle: reels.audioTitle,
        likeCount: reels.likeCount,
        viewCount: reels.viewCount,
        commentCount: reels.commentCount,
        createdAt: reels.createdAt,
        authorId: reels.userId,
        username: users.username,
        fullName: users.fullName,
        avatarMediaId: userProfiles.avatarMediaId,
        isVerified: users.isVerified,
        verificationColor: users.verificationColor,
        mediaId: media.id,
        kind: media.kind,
        width: media.width,
        height: media.height,
        durationMs: media.durationMs,
        blurhash: media.blurhash,
        thumbKey: media.thumbKey
      }).from(reels).innerJoin(users, eq(users.id, reels.userId)).innerJoin(userProfiles, eq(userProfiles.userId, users.id)).innerJoin(media, eq(media.id, reels.mediaId)).where(and(publishedContent(reels), eq(media.status, "ready"), inArray(reels.userId, reelAuthorIds))).orderBy(desc(reels.createdAt), desc(reels.id)).limit(100);
      foundReels = rows.filter(
        (row) => row.caption.toLowerCase().includes(term.toLowerCase()) || (row.audioTitle ?? "").toLowerCase().includes(term.toLowerCase())
      ).slice(0, query.limit).map((row) => ({
        id: row.id,
        author: authorFrom(row),
        media: {
          id: row.mediaId,
          kind: row.kind,
          url: `/media/${row.mediaId}`,
          thumbUrl: row.thumbKey ? `/media/${row.mediaId}?variant=thumb` : null,
          hasThumbnail: !!row.thumbKey,
          width: row.width,
          height: row.height,
          durationMs: row.durationMs,
          blurhash: row.blurhash
        },
        caption: row.caption,
        audioTitle: row.audioTitle,
        music: null,
        likeCount: row.likeCount,
        viewCount: Number(row.viewCount || 0),
        commentCount: row.commentCount,
        likedByMe: false,
        savedByMe: false,
        createdAt: new Date(row.createdAt).toISOString()
      }));
    }
  }
  return c.json({ users: foundUsers, posts: foundPosts, reels: foundReels, nextCursor: null, prefix, like: pattern });
});
// Onboarding suggestions are optional; official auto-follows are never shown here.
searchRouter.get("/onboarding-suggestions", requireAuth, async (c) => {
  const { id } = currentUser(c);
  const rows = await c.env.DB.prepare(`
    SELECT u.id, u.username, u.full_name, u.is_verified, u.verification_color,
           u.followers_count, p.avatar_media_id
      FROM users u
      LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE u.id != ?1 AND u.status = 'active' AND u.is_private = 0
       AND NOT EXISTS (SELECT 1 FROM official_accounts o WHERE o.user_id = u.id)
       AND NOT EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ?1 AND f.following_id = u.id)
       AND NOT EXISTS (SELECT 1 FROM follow_requests r WHERE r.requester_id = ?1 AND r.target_id = u.id AND r.status = 'pending')
       AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ?1 AND b.blocked_id = u.id)
                                                OR (b.blocker_id = u.id AND b.blocked_id = ?1))
     ORDER BY CASE lower(u.username) WHEN 'geniusmariba' THEN 0 WHEN 'geraldmariba' THEN 1 ELSE 2 END,
              u.followers_count DESC, u.id ASC
     LIMIT 12
  `).bind(id).all();
  return c.json({ accountId: id, items: (rows.results || []).map((r) => ({
    id: r.id, username: r.username, fullName: r.full_name,
    avatarUrl: avatarUrl(r.avatar_media_id), isVerified: Boolean(r.is_verified),
    badgeColor: r.verification_color || "blue", followersCount: r.followers_count
  })) }, 200, { "Cache-Control": "private, no-store" });
});
searchRouter.get("/suggestions", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select({
    id: users.id,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor,
    followersCount: users.followersCount,
    requiredFollow: sql`EXISTS (SELECT 1 FROM official_accounts oa WHERE oa.user_id = ${users.id} AND oa.handle IN ('alix.official', 'alphaandomegacollege'))`,
    followed: follows.followingId,
    requested: followRequests.targetId
  }).from(users).leftJoin(userProfiles, eq(userProfiles.userId, users.id))
    .leftJoin(follows, and(eq(follows.followingId, users.id), eq(follows.followerId, user.id)))
    .leftJoin(followRequests, and(eq(followRequests.targetId, users.id), eq(followRequests.requesterId, user.id), eq(followRequests.status, "pending")))
    .where(eq(users.isPrivate, false)).limit(100);
  const candidates = rows.filter((r) => r.id !== user.id);
  const blocked = await excludeBlocked(c, user.id, candidates.map((r) => r.id));
  return c.json({
    items: candidates.filter((r) => !blocked.has(r.id)).sort((a, b) => b.followersCount - a.followersCount).slice(0, 12).map((r) => ({
      id: r.id,
      username: r.username,
      fullName: r.fullName,
      avatarUrl: avatarUrl(r.avatarMediaId),
      isVerified: Boolean(r.isVerified),
      badgeColor: r.verificationColor ?? "blue",
      followersCount: r.followersCount,
      requiredFollow: Boolean(r.requiredFollow),
      followState: r.followed ? "following" : r.requested ? "requested" : "none"
    }))
  });
});
var search_default = searchRouter;

// src/routes/settings.ts
var settingsRouter = new Hono3();
var notificationsRouter = new Hono3();
settingsRouter.use("*", requireAuth);
settingsRouter.get("/", async (c) => {
  const user = currentUser(c);
  const [settingsRows, prefRows] = await Promise.all([
    db(c).select().from(userSettings).where(eq(userSettings.userId, user.id)).limit(1),
    db(c).select().from(notificationPreferences).where(eq(notificationPreferences.userId, user.id)).limit(1)
  ]);
  const s = settingsRows[0];
  const p = prefRows[0];
  return c.json({
    settings: {
      theme: s?.theme ?? "system",
      storyVisibility: s?.storyVisibility ?? "followers",
      language: s?.language ?? "en",
      isPrivate: user.isPrivate
    },
    notifications: {
      likes: p?.notifyLikes ?? true,
      comments: p?.notifyComments ?? true,
      follows: p?.notifyFollows ?? true,
      messages: p?.notifyMessages ?? true,
      storyReactions: p?.notifyStoryReactions ?? true,
      emailDigest: p?.emailDigest ?? false
    }
  });
});
settingsRouter.patch("/", async (c) => {
  const user = currentUser(c);
  const input = parseOrThrow(updateSettingsSchema, await jsonBody(c));
  const conn = db(c);
  const nowMs = Date.now();
  if (input.theme || input.storyVisibility) {
    await conn.update(userSettings).set({
      ...input.theme ? { theme: input.theme } : {},
      ...input.storyVisibility ? { storyVisibility: input.storyVisibility } : {},
      updatedAt: nowMs
    }).where(eq(userSettings.userId, user.id));
  }
  if (input.isPrivate !== void 0) {
    await conn.update(users).set({ isPrivate: input.isPrivate, updatedAt: nowMs }).where(eq(users.id, user.id));
  }
  const prefPatch = {
    ...input.notifyLikes !== void 0 ? { notifyLikes: input.notifyLikes } : {},
    ...input.notifyComments !== void 0 ? { notifyComments: input.notifyComments } : {},
    ...input.notifyFollows !== void 0 ? { notifyFollows: input.notifyFollows } : {},
    ...input.notifyMessages !== void 0 ? { notifyMessages: input.notifyMessages } : {}
  };
  if (Object.keys(prefPatch).length > 0) {
    await conn.update(notificationPreferences).set(prefPatch).where(eq(notificationPreferences.userId, user.id));
  }
  return c.json({ ok: true });
});
settingsRouter.get("/privacy", async (c) => {
  const user = currentUser(c);
  const row = await c.env.DB.prepare(
    `SELECT COALESCE(show_online, 'everyone') AS show_online,
            COALESCE(show_last_seen, 'everyone') AS show_last_seen,
            COALESCE(read_receipts, 1) AS read_receipts
     FROM user_settings WHERE user_id = ?`
  ).bind(user.id).first();
  return c.json({
    ok: true,
    privacy: {
      showOnline: row?.show_online ?? "everyone",
      showLastSeen: row?.show_last_seen ?? "everyone",
      readReceipts: row ? Boolean(row.read_receipts) : true
    }
  });
});
settingsRouter.patch("/privacy", async (c) => {
  const user = currentUser(c);
  const body = await c.req.json().catch(() => ({}));
  const visibility = (value) => value === "everyone" || value === "followers" || value === "nobody" ? value : null;
  const showOnline = visibility(body.showOnline);
  const showLastSeen = visibility(body.showLastSeen);
  const readReceipts = typeof body.readReceipts === "boolean" ? body.readReceipts ? 1 : 0 : null;
  const nowMs = Date.now();
  await c.env.DB.prepare(
    `INSERT INTO user_settings (user_id, updated_at) VALUES (?, ?)
     ON CONFLICT(user_id) DO UPDATE SET updated_at = excluded.updated_at`
  ).bind(user.id, nowMs).run();
  await c.env.DB.prepare(
    `UPDATE user_settings SET show_online = COALESCE(?, show_online),
       show_last_seen = COALESCE(?, show_last_seen),
       read_receipts = COALESCE(?, read_receipts), updated_at = ?
     WHERE user_id = ?`
  ).bind(showOnline, showLastSeen, readReceipts, nowMs, user.id).run();
  return c.json({ ok: true });
});
settingsRouter.post("/deactivate", async (c) => {
  const user = currentUser(c);
  const nowMs = Date.now();
  await db(c).update(users).set({ status: "deactivated", updatedAt: nowMs }).where(eq(users.id, user.id));
  await db(c).update(sessions).set({ revokedAt: nowMs }).where(eq(sessions.userId, user.id));
  await audit(c, { action: "user.deactivate", actorId: user.id, entityType: "user", entityId: user.id });
  return c.json({ ok: true });
});
settingsRouter.post("/delete-request", async (c) => {
  const user = currentUser(c);
  const input = parseOrThrow(deleteAccountSchema, await jsonBody(c));
  const rows = await db(c).select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id)).limit(1);
  const row = rows[0];
  if (!row || !await verifyPassword(input.password, row.passwordHash)) {
    throw badRequest("Password is incorrect", { password: "Password is incorrect" });
  }
  const nowMs = Date.now();
  await db(c).update(users).set({ status: "pending_deletion", deletionRequestedAt: nowMs, updatedAt: nowMs }).where(eq(users.id, user.id));
  await db(c).update(sessions).set({ revokedAt: nowMs }).where(eq(sessions.userId, user.id));
  await audit(c, { action: "user.delete_request", actorId: user.id, entityType: "user", entityId: user.id });
  return c.json({ ok: true, gracePeriodDays: 30 });
});
async function fetchNotificationRows(c, userId, includeCleared, limit) {
  return db(c).select({
    id: notifications.id,
    type: notifications.type,
    entityType: notifications.entityType,
    entityId: notifications.entityId,
    preview: notifications.preview,
    dedupeKey: notifications.dedupeKey,
    readAt: notifications.readAt,
    clearedAt: notifications.clearedAt,
    createdAt: notifications.createdAt,
    actorId: notifications.actorId,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor,
    commentPostId: sql`CASE WHEN ${notifications.type} = 'comment_like' AND ${notifications.entityType} = 'comment'
      THEN (SELECT post_id FROM comments WHERE id = ${notifications.entityId} AND deleted_at IS NULL) END`
  }).from(notifications).leftJoin(users, eq(users.id, notifications.actorId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(
    includeCleared ? eq(notifications.userId, userId) : and(eq(notifications.userId, userId), isNull(notifications.clearedAt))
  ).orderBy(desc(notifications.createdAt)).limit(limit);
}
__name(fetchNotificationRows, "fetchNotificationRows");
function serializeNotification(r) {
  return {
    id: r.id,
    type: r.type,
    actor: {
      id: r.actorId ?? "",
      username: r.username ?? "alix",
      fullName: r.fullName ?? "ALIX",
      avatarUrl: avatarUrl(r.avatarMediaId),
      isVerified: Boolean(r.isVerified),
      badgeColor: r.verificationColor ?? "blue"
    },
    entityType: r.entityType,
    entityId: r.entityId,
    preview: r.preview,
    ...(r.type === "mention" && { commentId: /^mention:(?:post|reel):([^:]+):/.exec(r.dedupeKey || "")?.[1] || null }),
    ...(r.type === "comment_like" && r.commentPostId && { postId: r.commentPostId, commentId: r.entityId }),
    readAt: r.readAt ? new Date(r.readAt).toISOString() : null,
    clearedAt: r.clearedAt ? new Date(r.clearedAt).toISOString() : null,
    createdAt: new Date(r.createdAt).toISOString()
  };
}
__name(serializeNotification, "serializeNotification");
notificationsRouter.get("/", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await fetchNotificationRows(c, user.id, false, 50);
  const unread = rows.filter((r) => r.readAt === null).length;
  return c.json({ unread, items: rows.map(serializeNotification) });
});
notificationsRouter.get("/history", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await fetchNotificationRows(c, user.id, true, 100);
  return c.json({ items: rows.map(serializeNotification) });
});
notificationsRouter.post("/clear", requireAuth, async (c) => {
  const user = currentUser(c);
  const now2 = Date.now();
  await db(c).update(notifications).set({ clearedAt: now2, readAt: now2, dedupeKey: null }).where(and(eq(notifications.userId, user.id), isNull(notifications.clearedAt)));
  return c.json({ ok: true });
});
notificationsRouter.post("/:id/read", requireAuth, async (c) => {
  const user = currentUser(c);
  await db(c).update(notifications).set({ readAt: Date.now() }).where(and(eq(notifications.id, c.req.param("id")), eq(notifications.userId, user.id)));
  return c.json({ ok: true });
});
notificationsRouter.post("/read-all", requireAuth, async (c) => {
  const user = currentUser(c);
  await db(c).update(notifications).set({ readAt: Date.now() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  return c.json({ ok: true });
});

// src/routes/uploads.ts
var uploads = new Hono3();
var EXT = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm"
};
function parsePurpose(raw2) {
  switch (raw2) {
    case "story":
    case "reel":
    case "avatar":
    case "message":
      return raw2;
    default:
      return "post";
  }
}
__name(parsePurpose, "parsePurpose");
uploads.post("/upload", requireAuth, rateLimit({ bucket: "upload", limit: 40, windowMs: 60 * 60 * 1e3 }), async (c) => {
  const user = currentUser(c);
  const contentType = c.req.header("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    throw badRequest("Upload must be multipart/form-data");
  }
  const form = await c.req.formData();
  const entry = form.get("file");
  if (entry === null || typeof entry === "string") throw badRequest("No file provided");
  const file = entry;
  const purpose = parsePurpose(form.get("purpose")?.toString());
  const declaredKind = form.get("kind")?.toString();
  const mime = file.type.toLowerCase();
  const isAvatar = purpose === "avatar";
  const limits = mime.startsWith("video/") ? MEDIA_LIMITS.video : MEDIA_LIMITS.image;
  if (!limits.mimeTypes.includes(mime)) {
    throw badRequest(`Unsupported file type: ${mime || "unknown"}`);
  }
  if (isAvatar && !mime.startsWith("image/")) {
    throw badRequest("Profile pictures must be images");
  }
  if (declaredKind && declaredKind !== (mime.startsWith("video/") ? "video" : "image")) {
    throw badRequest("Declared kind does not match the file type");
  }
  if (file.size > limits.maxBytes) {
    throw tooLarge(`Maximum size is ${Math.round(limits.maxBytes / (1024 * 1024))} MB`);
  }
  if (file.size === 0) throw badRequest("File is empty");
  if (!matchesUploadHeader(await uploadHeader(file), mime)) throw badRequest("File does not match its media type");
  const scan = await scanUpload(c.env, c.env.UPLOAD_SCANNER ? file.stream() : null, mime);
  if (scan !== 204) return c.json({ error: { message: scanUploadError(scan) } }, scan);
  const kind = mime.startsWith("video/") ? "video" : "image";
  const id2 = nextId();
  const ext = EXT[mime] ?? (kind === "video" ? "mp4" : "jpg");
  const r2Key = `${kind}/${user.id}/${id2}.${ext}`;
  await c.env.MEDIA.put(r2Key, file.stream(), {
    httpMetadata: {
      contentType: mime,
      cacheControl: isAvatar ? "public, max-age=31536000" : "private, max-age=3600"
    },
    customMetadata: { ownerId: user.id, mediaId: id2 }
  });
  // A poster is optional: a failed or unsupported thumbnail must not prevent
  // the original video from being uploaded. It uses the same media access path.
  let thumbKey = kind === "image" ? r2Key : null;
  const thumbnail = form.get("thumbnail");
  if (kind === "video" && thumbnail && typeof thumbnail !== "string" &&
      thumbnail.type.toLowerCase() === "image/jpeg" && thumbnail.size > 3 && thumbnail.size <= 1024 * 1024) {
    try {
      const bytes = new Uint8Array(await thumbnail.arrayBuffer());
      if (matchesUploadHeader(bytes, "image/jpeg") &&
          await scanUpload(c.env, c.env.UPLOAD_SCANNER ? thumbnail.stream() : null, "image/jpeg") === 204) {
        const key = `thumb/${user.id}/${id2}.jpg`;
        await c.env.MEDIA.put(key, bytes, {
          httpMetadata: { contentType: "image/jpeg", cacheControl: "private, max-age=3600" },
          customMetadata: { ownerId: user.id, mediaId: id2 }
        });
        thumbKey = key;
      }
    } catch { /* fall back to generating a frame on the viewer's device */ }
  }
  const width = Number(form.get("width") ?? 0) || null;
  const height = Number(form.get("height") ?? 0) || null;
  const durationMs = Number(form.get("durationMs") ?? 0) || null;
  await db(c).insert(media).values({
    id: id2,
    ownerId: user.id,
    kind,
    purpose,
    r2Key,
    thumbKey,
    mimeType: mime,
    sizeBytes: file.size,
    width,
    height,
    durationMs,
    status: "ready",
    visibility: isAvatar ? "public" : "followers",
    createdAt: Date.now()
  });
  return c.json(
    {
      media: {
        id: id2,
        kind,
        url: mediaUrl(id2),
        thumbUrl: thumbUrl(id2),
        hasThumbnail: !!thumbKey,
        width,
        height,
        durationMs,
        blurhash: null
      }
    },
    201
  );
});
uploads.delete("/:id", requireAuth, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select().from(media).where(eq(media.id, id2)).limit(1);
  const row = rows[0];
  if (!row) throw notFound("Upload not found");
  if (row.ownerId !== user.id) throw forbidden("That upload is not yours");
  const attached = await db(c).select({ postId: postMedia.postId }).from(postMedia).where(eq(postMedia.mediaId, id2)).limit(1);
  if (attached.length > 0 || await c.env.DB.prepare("SELECT 1 FROM reels WHERE media_id=?").bind(id2).first()) throw forbidden("That media is already published");
  await c.env.MEDIA.delete(row.r2Key);
  if (row.thumbKey && row.thumbKey !== row.r2Key) await c.env.MEDIA.delete(row.thumbKey);
  await db(c).delete(media).where(eq(media.id, id2));
  return c.json({ ok: true });
});
var uploads_default = uploads;

// src/routes/users.ts
var usersRouter = new Hono3();
usersRouter.get("/mentions/lookup", requireAuth, rateLimit({ bucket: "mention-lookup", limit: 90, windowMs: 60000 }), async (c) => {
  const viewer = currentUser(c);
  const exact = (c.req.query("names") || "").slice(0, 420).split(",").filter(name => /^[a-z0-9_][a-z0-9_.]{0,29}$/.test(name)).slice(0, 12);
  const q = (c.req.query("q") || "").toLowerCase().slice(0, 30);
  if (!exact.length && q && !/^[a-z0-9_][a-z0-9_.]{0,29}$/.test(q)) return c.json({ items: [] });
  const rows = await db(c).select({ authorId: users.id, username: users.username, fullName: users.fullName, avatarMediaId: userProfiles.avatarMediaId, isVerified: users.isVerified, verificationColor: users.verificationColor }).from(users).leftJoin(userProfiles, eq(users.id, userProfiles.userId)).where(and(
    eq(users.status, "active"), exact.length ? inArray(users.username, exact) : sql`${users.username} >= ${q} AND ${users.username} < ${q + "\uffff"}`,
    sql`NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ${viewer.id} AND b.blocked_id = ${users.id}) OR (b.blocked_id = ${viewer.id} AND b.blocker_id = ${users.id}))`
  )).orderBy(sql`EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ${viewer.id} AND f.following_id = ${users.id}) DESC`, asc(users.username)).limit(exact.length ? 12 : 7);
  return c.json({ items: rows.map(authorFrom) });
});

var profileColumns = {
  id: users.id,
  username: users.username,
  fullName: users.fullName,
  isPrivate: users.isPrivate,
  isVerified: users.isVerified,
  verificationColor: users.verificationColor,
  createdAt: users.createdAt,
  bio: userProfiles.bio,
  website: userProfiles.website,
  avatarMediaId: userProfiles.avatarMediaId,
  coverMediaId: userProfiles.coverMediaId,
  postsCount: users.postsCount,
  followersCount: users.followersCount,
  followingCount: users.followingCount,
  requiredFollow: sql`EXISTS (SELECT 1 FROM official_accounts oa WHERE oa.user_id = ${users.id} AND oa.handle IN ('alix.official', 'alphaandomegacollege'))`
};
async function findByUsernameOrId(c, key) {
  const rows = await db(c).select(profileColumns).from(users).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(or(eq(users.username, key.toLowerCase()), eq(users.id, key))).limit(1);
  return rows[0] ?? null;
}
__name(findByUsernameOrId, "findByUsernameOrId");
function toProfile(row, followState) {
  return {
    id: row.id,
    username: row.username,
    fullName: row.fullName,
    avatarUrl: avatarUrl(row.avatarMediaId),
    coverUrl: avatarUrl(row.coverMediaId),
    bio: row.bio ?? "",
    website: row.website ?? "",
    isPrivate: Boolean(row.isPrivate),
    isVerified: Boolean(row.isVerified),
    badgeColor: row.verificationColor ?? "blue",
    stats: {
      posts: row.postsCount,
      followers: row.followersCount,
      following: row.followingCount
    },
    followState,
    requiredFollow: Boolean(row.requiredFollow),
    createdAt: new Date(row.createdAt).toISOString()
  };
}
__name(toProfile, "toProfile");
usersRouter.get("/me", requireAuth, async (c) => {
  const user = currentUser(c);
  const row = await findByUsernameOrId(c, user.id);
  if (!row) throw notFound("Profile not found");
  return c.json({ profile: toProfile(row, "self") });
});
usersRouter.patch("/me", requireAuth, async (c) => {
  const user = currentUser(c);
  const input = parseOrThrow(updateProfileSchema, await jsonBody(c));
  const conn = db(c);
  const nowMs = Date.now();
  if (input.coverMediaId) {
    const ownedCover = await conn.select({id: media.id}).from(media).where(and(
      eq(media.id, input.coverMediaId), eq(media.ownerId, user.id), eq(media.kind, "image"),
      eq(media.purpose, "avatar"), eq(media.status, "ready")
    )).limit(1);
    if (!ownedCover.length) throw badRequest("Choose an uploaded profile poster");
  }
  if (input.username && input.username !== user.username) {
    const taken = await conn.select({ id: users.id }).from(users).where(eq(users.username, input.username)).limit(1);
    if (taken[0]) throw conflict("That username is already taken", { username: "That username is already taken" });
  }
  // The name ALIX is reserved: only an account that already has it keeps it.
  if (input.username && input.username !== user.username && /alix/i.test(input.username) && !/alix/i.test(user.username || "")) {
    throw badRequest("Accounts cannot use \"ALIX\" in the username", { username: "Accounts cannot use \"ALIX\" in the username" });
  }
  if (input.fullName !== void 0 && /alix/i.test(input.fullName) && !/alix/i.test(user.username || "")) {
    throw badRequest("Accounts cannot use \"ALIX\" in the name", { fullName: "Accounts cannot use \"ALIX\" in the name" });
  }
  if (input.fullName !== void 0 || input.username !== void 0) {
    await conn.update(users).set({
      ...input.fullName !== void 0 ? { fullName: input.fullName } : {},
      ...input.username !== void 0 ? { username: input.username } : {},
      updatedAt: nowMs
    }).where(eq(users.id, user.id));
  }
  if (input.bio !== void 0 || input.website !== void 0 || input.avatarMediaId !== void 0 || input.coverMediaId !== void 0) {
    await conn.update(userProfiles).set({
      ...input.bio !== void 0 ? { bio: input.bio } : {},
      ...input.website !== void 0 ? { website: input.website } : {},
      ...input.avatarMediaId !== void 0 ? { avatarMediaId: input.avatarMediaId } : {},
      ...input.coverMediaId !== void 0 ? { coverMediaId: input.coverMediaId } : {},
      updatedAt: nowMs
    }).where(eq(userProfiles.userId, user.id));
  }
  await audit(c, { action: "user.profile_update", actorId: user.id, entityType: "user", entityId: user.id });
  const row = await findByUsernameOrId(c, user.id);
  return c.json({ profile: toProfile(row, "self") });
});
usersRouter.get("/:username", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const row = await findByUsernameOrId(c, c.req.param("username"));
  if (!row) throw notFound("Profile not found");
  const state = await followStateFor(c, viewer?.id ?? null, row.id);
  if (state === "blocked") throw notFound("Profile not found");
  return c.json({ profile: toProfile(row, state) });
});
usersRouter.get("/:username/posts", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const row = await findByUsernameOrId(c, c.req.param("username"));
  if (!row) throw notFound("Profile not found");
  const canView = await canViewOwnerContent(c, viewer?.id ?? null, row.id);
  if (!canView) return c.json({ items: [], nextCursor: null, locked: true });
  const limit = limitSchema.parse(c.req.query("limit") ?? void 0);
  const result = await listPosts(c, viewer?.id ?? null, {
    authorId: row.id,
    cursor: c.req.query("cursor"),
    limit
  });
  return c.json({ ...result, locked: false });
});
usersRouter.get("/:username/reposts", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const row = await findByUsernameOrId(c, c.req.param("username"));
  if (!row) throw notFound("Profile not found");
  const canView = await canViewOwnerContent(c, viewer?.id ?? null, row.id);
  if (!canView) return c.json({ items: [], nextCursor: null, locked: true });
  const limit = limitSchema.parse(c.req.query("limit") ?? void 0);
  const repostRows = await db(c).select({ postId: reposts.postId, createdAt: reposts.createdAt }).from(reposts).where(eq(reposts.userId, row.id)).orderBy(desc(reposts.createdAt)).limit(limit);
  const items = [];
  for (const rr of repostRows) {
    const post = await getPost(c, rr.postId, viewer?.id ?? null);
    if (!post) continue;
    items.push({
      ...post,
      repostedBy: { id: row.id, username: row.username, fullName: row.fullName },
      repostId: `${row.id}:${rr.postId}`,
      repostedAt: new Date(rr.createdAt).toISOString()
    });
  }
  return c.json({ items, nextCursor: null, locked: false });
});
usersRouter.post("/:id/follow", requireAuth, rateLimit({ bucket: "follow", limit: 60, windowMs: 60 * 1e3 }), async (c) => {
  const user = currentUser(c);
  const accountGuard = c.req.header("X-Alix-Account");
  if (accountGuard && accountGuard !== user.id) throw conflict("The active account has changed");
  const targetId = c.req.param("id");
  if (targetId === user.id) throw badRequest("You cannot follow yourself");
  const target = await db(c).select({ isPrivate: users.isPrivate, requiredFollow: sql`EXISTS (SELECT 1 FROM official_accounts oa WHERE oa.user_id = ${users.id} AND oa.handle IN ('alix.official', 'alphaandomegacollege'))` }).from(users).where(eq(users.id, targetId)).limit(1);
  if (!target[0]) throw notFound("Profile not found");
  const blocked = await db(c).select({ blockerId: blocks.blockerId }).from(blocks).where(
    or(
      and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, targetId)),
      and(eq(blocks.blockerId, targetId), eq(blocks.blockedId, user.id))
    )
  ).limit(1);
  if (blocked[0]) throw notFound("Profile not found");
  if (target[0].isPrivate) {
    await db(c).insert(followRequests).values({ id: nextId(), requesterId: user.id, targetId, status: "pending", createdAt: Date.now() }).onConflictDoUpdate({
      target: [followRequests.requesterId, followRequests.targetId],
      set: { status: "pending", respondedAt: null }
    });
    await notify(c, {
      userId: targetId,
      actorId: user.id,
      type: "follow_request",
      entityType: "user",
      entityId: user.id,
      dedupeKey: `follow_request:${user.id}`
    });
    return c.json({ followState: "requested" });
  }
  await db(c).insert(follows).values({ followerId: user.id, followingId: targetId, createdAt: Date.now() }).onConflictDoNothing();
  await notify(c, {
    userId: targetId,
    actorId: user.id,
    type: "follow",
    entityType: "user",
    entityId: user.id,
    dedupeKey: `follow:${user.id}`
  });
  return c.json({ followState: "following", requiredFollow: Boolean(target[0].requiredFollow) });
});
usersRouter.delete("/:id/follow", requireAuth, async (c) => {
  const user = currentUser(c);
  const targetId = c.req.param("id");
  const required = await c.env.DB.prepare(
    "SELECT 1 FROM official_accounts WHERE user_id = ? AND handle IN ('alix.official', 'alphaandomegacollege') LIMIT 1"
  ).bind(targetId).first();
  if (required) throw forbidden("Following official ALIX accounts is required");
  await db(c).delete(follows).where(and(eq(follows.followerId, user.id), eq(follows.followingId, targetId)));
  await db(c).delete(followRequests).where(and(eq(followRequests.requesterId, user.id), eq(followRequests.targetId, targetId)));
  await removeNotification(c, targetId, `follow:${user.id}`);
  await removeNotification(c, targetId, `follow_request:${user.id}`);
  return c.json({ followState: "none" });
});
async function listProfileConnections(c, kind) {
  const viewer = c.get("user");
  const owner = await findByUsernameOrId(c, c.req.param("username"));
  if (!owner) throw notFound("Profile not found");
  if (!await canViewOwnerContent(c, viewer?.id ?? null, owner.id)) return c.json({ items: [], nextCursor: null });
  const limit = limitSchema.parse(c.req.query("limit") ?? void 0);
  const cursor = decodeCursor(cursorSchema.parse(c.req.query("cursor") ?? void 0));
  const memberId = kind === "followers" ? follows.followerId : follows.followingId;
  const ownerId = kind === "followers" ? follows.followingId : follows.followerId;
  const conditions = [eq(ownerId, owner.id), eq(users.status, "active")];
  if (viewer) conditions.push(sql`NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ${viewer.id} AND b.blocked_id = ${users.id}) OR (b.blocked_id = ${viewer.id} AND b.blocker_id = ${users.id}))`);
  if (cursor) conditions.push(or(lt(follows.createdAt, cursor.createdAt), and(eq(follows.createdAt, cursor.createdAt), lt(memberId, cursor.id))));
  const rows = await db(c).select({
    id: users.id, username: users.username, fullName: users.fullName, avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified, verificationColor: users.verificationColor, createdAt: follows.createdAt,
    requiredFollow: sql`EXISTS (SELECT 1 FROM official_accounts oa WHERE oa.user_id = ${users.id} AND oa.handle IN ('alix.official', 'alphaandomegacollege'))`,
    viewerFollows: viewer ? sql`EXISTS (SELECT 1 FROM follows vf WHERE vf.follower_id = ${viewer.id} AND vf.following_id = ${users.id})` : sql`0`,
    viewerRequested: viewer ? sql`EXISTS (SELECT 1 FROM follow_requests vr WHERE vr.requester_id = ${viewer.id} AND vr.target_id = ${users.id} AND vr.status = 'pending')` : sql`0`
  }).from(follows).innerJoin(users, eq(users.id, memberId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id))
    .where(and(...conditions)).orderBy(desc(follows.createdAt), desc(memberId)).limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return c.json({ items: page.map(r => ({
    id: r.id, username: r.username, fullName: r.fullName, avatarUrl: avatarUrl(r.avatarMediaId),
    isVerified: Boolean(r.isVerified), badgeColor: r.verificationColor ?? "blue", requiredFollow: Boolean(r.requiredFollow),
    followState: viewer?.id === r.id ? "self" : r.viewerFollows ? "following" : r.viewerRequested ? "requested" : "none"
  })), nextCursor: rows.length > limit && last ? encodeCursor(last.createdAt, last.id) : null });
}
usersRouter.get("/:username/followers", optionalAuth, (c) => listProfileConnections(c, "followers"));
usersRouter.get("/:username/following", optionalAuth, (c) => listProfileConnections(c, "following"));
usersRouter.get("/me/follow-requests", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select({
    id: followRequests.id,
    createdAt: followRequests.createdAt,
    requesterId: users.id,
    username: users.username,
    fullName: users.fullName,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor,
    avatarMediaId: userProfiles.avatarMediaId
  }).from(followRequests).innerJoin(users, eq(users.id, followRequests.requesterId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(eq(followRequests.targetId, user.id), eq(followRequests.status, "pending"))).orderBy(desc(followRequests.createdAt));
  return c.json({
    items: rows.map((r) => ({
      id: r.id,
      createdAt: new Date(r.createdAt).toISOString(),
      user: {
        id: r.requesterId,
        username: r.username,
        fullName: r.fullName,
        isVerified: Boolean(r.isVerified),
        badgeColor: r.verificationColor ?? "blue",
        avatarUrl: avatarUrl(r.avatarMediaId)
      }
    }))
  });
});
usersRouter.post("/follow-requests/:id/:action", requireAuth, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const action = c.req.param("action");
  if (action !== "accept" && action !== "reject") throw badRequest("Unknown action");
  const rows = await db(c).select({ requesterId: followRequests.requesterId, targetId: followRequests.targetId, status: followRequests.status }).from(followRequests).where(eq(followRequests.id, id2)).limit(1);
  const row = rows[0];
  if (!row || row.targetId !== user.id) throw notFound("Request not found");
  if (row.status !== "pending") throw conflict("That request has already been handled");
  await db(c).update(followRequests).set({ status: action === "accept" ? "accepted" : "rejected", respondedAt: Date.now() }).where(eq(followRequests.id, id2));
  if (action === "accept") {
    await db(c).insert(follows).values({ followerId: row.requesterId, followingId: user.id, createdAt: Date.now() }).onConflictDoNothing();
    await notify(c, {
      userId: row.requesterId,
      actorId: user.id,
      type: "follow_accepted",
      entityType: "user",
      entityId: user.id,
      dedupeKey: `follow_accepted:${user.id}`
    });
  }
  return c.json({ ok: true });
});
usersRouter.post("/:id/block", requireAuth, async (c) => {
  const user = currentUser(c);
  const targetId = c.req.param("id");
  if (targetId === user.id) throw badRequest("You cannot block yourself");
  await db(c).insert(blocks).values({ blockerId: user.id, blockedId: targetId, createdAt: Date.now() }).onConflictDoNothing();
  await db(c).delete(follows).where(and(eq(follows.followerId, targetId), eq(follows.followingId, user.id)));
  await db(c).delete(follows).where(and(eq(follows.followerId, user.id), eq(follows.followingId, targetId)));
  await audit(c, { action: "user.block", actorId: user.id, entityType: "user", entityId: targetId });
  c.executionCtx.waitUntil(alixPublish(c.env, [user.id, targetId], { type: "conversation-access" }));
  return c.json({ blocked: true });
});
usersRouter.delete("/:id/block", requireAuth, async (c) => {
  const user = currentUser(c);
  const targetId = c.req.param("id");
  await db(c).delete(blocks).where(and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, targetId)));
  c.executionCtx.waitUntil(alixPublish(c.env, [user.id, targetId], { type: "conversation-access" }));
  return c.json({ blocked: false });
});
usersRouter.get("/me/blocked", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select({ id: users.id, username: users.username, fullName: users.fullName, avatarMediaId: userProfiles.avatarMediaId }).from(blocks).innerJoin(users, eq(users.id, blocks.blockedId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(eq(blocks.blockerId, user.id));
  return c.json({
    items: rows.map((r) => ({ id: r.id, username: r.username, fullName: r.fullName, avatarUrl: avatarUrl(r.avatarMediaId) }))
  });
});
var users_default = usersRouter;

// src/lib/admin.ts
function values(raw2) {
  return new Set(
    (raw2 ?? "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean)
  );
}
__name(values, "values");
function isAdminUser(env2, user) {
  return values(env2.ADMIN_USERNAMES).has(user.username.toLowerCase()) || values(env2.ADMIN_EMAILS).has(user.email.toLowerCase());
}
__name(isAdminUser, "isAdminUser");

// src/routes/verification.ts
var verificationRouter = new Hono3();
function serializeRequest(row) {
  return {
    id: row.id,
    reason: row.reason,
    links: row.links,
    status: row.status,
    reviewNote: row.reviewNote,
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString()
  };
}
__name(serializeRequest, "serializeRequest");
verificationRouter.get("/status", requireAuth, async (c) => {
  const user = currentUser(c);
  const conn = db(c);
  const [account] = await conn.select({ isVerified: users.isVerified, verificationColor: users.verificationColor }).from(users).where(eq(users.id, user.id)).limit(1);
  const [request] = await conn.select().from(verificationRequests).where(eq(verificationRequests.userId, user.id)).limit(1);
  return c.json({
    isVerified: Boolean(account?.isVerified),
    badgeColor: account?.verificationColor ?? "blue",
    isAdmin: isAdminUser(c.env, user),
    request: request ? serializeRequest(request) : null
  });
});
verificationRouter.post(
  "/request",
  requireAuth,
  rateLimit({ bucket: "verification", limit: 3, windowMs: 24 * 60 * 60 * 1e3 }),
  async (c) => {
    const user = currentUser(c);
    const input = parseOrThrow(verificationRequestSchema, await jsonBody(c));
    const conn = db(c);
    const [account] = await conn.select({ isVerified: users.isVerified }).from(users).where(eq(users.id, user.id)).limit(1);
    if (account?.isVerified) throw badRequest("Your account is already verified");
    const [existing] = await conn.select({ status: verificationRequests.status }).from(verificationRequests).where(eq(verificationRequests.userId, user.id)).limit(1);
    if (existing?.status === "pending") throw badRequest("Your verification request is already under review");
    const nowMs = Date.now();
    await conn.insert(verificationRequests).values({
      id: nextId(),
      userId: user.id,
      reason: input.reason,
      links: input.links ?? "",
      status: "pending",
      createdAt: nowMs,
      updatedAt: nowMs
    }).onConflictDoUpdate({
      target: verificationRequests.userId,
      set: {
        reason: input.reason,
        links: input.links ?? "",
        status: "pending",
        reviewNote: null,
        reviewedBy: null,
        updatedAt: nowMs
      }
    });
    const [request] = await conn.select().from(verificationRequests).where(eq(verificationRequests.userId, user.id)).limit(1);
    return c.json({ request: request ? serializeRequest(request) : null }, 201);
  }
);
verificationRouter.get("/admin/requests", requireAuth, async (c) => {
  const user = currentUser(c);
  if (!isAdminUser(c.env, user)) throw forbidden("Only ALIX admins can review verification requests");
  const rows = await db(c).select({
    id: verificationRequests.id,
    reason: verificationRequests.reason,
    links: verificationRequests.links,
    status: verificationRequests.status,
    reviewNote: verificationRequests.reviewNote,
    createdAt: verificationRequests.createdAt,
    updatedAt: verificationRequests.updatedAt,
    userId: users.id,
    username: users.username,
    fullName: users.fullName,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor,
    avatarMediaId: userProfiles.avatarMediaId
  }).from(verificationRequests).innerJoin(users, eq(users.id, verificationRequests.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(eq(verificationRequests.status, "pending")).orderBy(desc(verificationRequests.updatedAt));
  return c.json({
    items: rows.map((row) => ({
      ...serializeRequest(row),
      user: {
        id: row.userId,
        username: row.username,
        fullName: row.fullName,
        avatarUrl: avatarUrl(row.avatarMediaId),
        isVerified: Boolean(row.isVerified),
        badgeColor: row.verificationColor
      }
    }))
  });
});
verificationRouter.post("/admin/requests/:id/approve", requireAuth, async (c) => {
  const admin = currentUser(c);
  if (!isAdminUser(c.env, admin)) throw forbidden("Only ALIX admins can review verification requests");
  const id2 = c.req.param("id");
  const conn = db(c);
  const [request] = await conn.select({ id: verificationRequests.id, userId: verificationRequests.userId, status: verificationRequests.status }).from(verificationRequests).where(eq(verificationRequests.id, id2)).limit(1);
  if (!request) throw notFound("Verification request not found");
  if (request.status !== "pending") throw badRequest("That request has already been reviewed");
  const nowMs = Date.now();
  await conn.batch([
    conn.update(verificationRequests).set({ status: "approved", reviewedBy: admin.id, reviewNote: null, updatedAt: nowMs }).where(and(eq(verificationRequests.id, id2), eq(verificationRequests.status, "pending"))),
    conn.update(users).set({ isVerified: true, verificationColor: "blue", updatedAt: nowMs }).where(eq(users.id, request.userId))
  ]);
  return c.json({ ok: true });
});
verificationRouter.post("/admin/requests/:id/reject", requireAuth, async (c) => {
  const admin = currentUser(c);
  if (!isAdminUser(c.env, admin)) throw forbidden("Only ALIX admins can review verification requests");
  const id2 = c.req.param("id");
  const input = parseOrThrow(verificationReviewSchema, await jsonBody(c));
  const conn = db(c);
  const [request] = await conn.select({ id: verificationRequests.id, status: verificationRequests.status }).from(verificationRequests).where(eq(verificationRequests.id, id2)).limit(1);
  if (!request) throw notFound("Verification request not found");
  if (request.status !== "pending") throw badRequest("That request has already been reviewed");
  await conn.update(verificationRequests).set({
    status: "rejected",
    reviewedBy: admin.id,
    reviewNote: input.note || null,
    updatedAt: Date.now()
  }).where(and(eq(verificationRequests.id, id2), eq(verificationRequests.status, "pending")));
  return c.json({ ok: true });
});

// src/durable-objects/messenger.ts
import { DurableObject } from "cloudflare:workers";
var MessengerRoom = class extends DurableObject {
  static {
    __name(this, "MessengerRoom");
  }
  sockets = /* @__PURE__ */ new Map();
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/broadcast" && request.method === "POST") {
      const event = await request.json();
      this.broadcast(event);
      return new Response("ok");
    }
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected websocket upgrade", { status: 426 });
    }
    const userId = url.searchParams.get("userId");
    const conversationId = url.searchParams.get("conversationId");
    if (!userId || !conversationId) return new Response("Missing identity", { status: 401 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    this.sockets.set(server, { userId, conversationId, socket: server });
    server.send(JSON.stringify({ type: "ready", conversationId, userId }));
    this.broadcast({ type: "presence", conversationId, userIds: this.activeUserIds() });
    return new Response(null, { status: 101, webSocket: client });
  }
  activeUserIds() {
    return [...new Set([...this.sockets.values()].map((s) => s.userId))];
  }
  broadcast(event, except2) {
    const data = JSON.stringify(event);
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === except2) continue;
      try {
        socket.send(data);
      } catch {
      }
    }
  }
  async webSocketMessage(ws, raw2) {
    if (typeof raw2 !== "string") return;
    const meta = this.sockets.get(ws);
    if (!meta) return;
    let parsed = {};
    try {
      parsed = JSON.parse(raw2);
    } catch {
      return;
    }
    if (parsed.type === "typing") {
      this.broadcast(
        {
          type: "typing",
          conversationId: meta.conversationId,
          userId: meta.userId,
          typing: Boolean(parsed.typing)
        },
        ws
      );
    } else if (parsed.type === "ping") {
      ws.send(JSON.stringify({ type: "pong" }));
    }
  }
  async webSocketClose(ws) {
    const meta = this.sockets.get(ws);
    this.sockets.delete(ws);
    try {
      ws.close();
    } catch {
    }
    if (meta) {
      this.broadcast({ type: "presence", conversationId: meta.conversationId, userIds: this.activeUserIds() });
    }
  }
  async webSocketError(ws) {
    this.sockets.delete(ws);
  }
};

// src/durable-objects/presence.ts
import { DurableObject as DurableObject2 } from "cloudflare:workers";
var PresenceHub = class extends DurableObject2 {
  static {
    __name(this, "PresenceHub");
  }
  sockets = /* @__PURE__ */ new Set();
  userId = null;
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/push" && request.method === "POST") {
      const event = await request.json();
      this.broadcast(JSON.stringify(event));
      return new Response("ok");
    }
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected websocket upgrade", { status: 426 });
    }
    const who = request.headers.get("x-alix-user-id") || url.searchParams.get("userId") || "";
    if (who) this.userId = who;
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    this.sockets.add(server);
    const online = this.sockets.size === 1;
    if (online && this.env && this.env.DB && who) {
      this.ctx.waitUntil(this.markPresence(who, true));
    }
    server.send(JSON.stringify({ type: "ready" }));
    return new Response(null, { status: 101, webSocket: client });
  }
  broadcast(data) {
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(data);
      } catch {
        this.sockets.delete(socket);
      }
    }
  }
  async webSocketMessage(ws, raw2) {
    if (raw2 === "ping") ws.send("pong");
  }
  async webSocketClose(ws) {
    this.sockets.delete(ws);
    try {
      ws.close();
    } catch {
    }
    if (this.sockets.size === 0 && this.userId && this.env && this.env.DB) {
      this.markPresence(this.userId, false).catch(() => {});
    }
  }
  async markPresence(userId, isOnline) {
    const nowMs = Date.now();
    await this.env.DB.prepare(
      "INSERT INTO user_presence (user_id, status, last_seen_at, updated_at) VALUES (?, ?, ?, ?) " +
      "ON CONFLICT(user_id) DO UPDATE SET status = excluded.status, last_seen_at = excluded.last_seen_at, updated_at = excluded.updated_at"
    ).bind(userId, isOnline ? "online" : "offline", nowMs, nowMs).run();
  }
};

// src/durable-objects/rate-limiter.ts
import { DurableObject as DurableObject3 } from "cloudflare:workers";
var RateLimiter = class extends DurableObject3 {
  static {
    __name(this, "RateLimiter");
  }
  cache = null;
  async take(key, limit, windowMs) {
    const nowMs = Date.now();
    const stateKey = `rl:${key}`;
    let win = this.cache;
    if (!win) {
      win = await this.ctx.storage.get(stateKey) ?? null;
    }
    if (!win || nowMs - win.windowStart >= windowMs) {
      win = { windowStart: nowMs, count: 0 };
    }
    win.count += 1;
    this.cache = win;
    if (win.count === 1) {
      await this.ctx.storage.put(stateKey, win);
      await this.ctx.storage.setAlarm(win.windowStart + windowMs);
    }
    const remaining = Math.max(0, limit - win.count);
    return {
      ok: win.count <= limit,
      remaining,
      retryAfter: Math.max(0, Math.ceil((win.windowStart + windowMs - nowMs) / 1e3))
    };
  }
  async reset(key) {
    this.cache = null;
    await this.ctx.storage.delete(`rl:${key}`);
  }
  async alarm() {
    const entries = await this.ctx.storage.list({ prefix: "rl:" });
    const nowMs = Date.now();
    for (const [key, win] of entries) {
      if (win && nowMs - win.windowStart > 60 * 60 * 1e3) await this.ctx.storage.delete(key);
    }
    this.cache = null;
  }
};

// src/index.ts
var app = new Hono3();
app.use("*", async (c, next) => {
  c.set("requestId", nextId());
  c.header("X-Request-Id", c.get("requestId"));
  await next();
});
app.use("*", logger());
app.use(
  "*",
  secureHeaders({
    crossOriginResourcePolicy: "cross-origin",
    referrerPolicy: "strict-origin-when-cross-origin",
    xFrameOptions: "DENY"
  })
);
function isAllowedOrigin(c, origin) {
  const allowed = [c.env.APP_ORIGIN, c.env.API_ORIGIN];
  // Local development origins must never be trusted by a production API.
  if (c.env.ENVIRONMENT === "development") allowed.push("http://localhost:8080", "http://127.0.0.1:8080");
  if (allowed.includes(origin)) return true;
  try {
    const originHost = new URL(origin).host;
    const requestHost = c.req.header("x-forwarded-host") ?? c.req.header("host");
    if (Boolean(requestHost) && originHost === requestHost) return true;
    if (originHost === "alix-app.pages.dev" || originHost.endsWith(".alix-app.pages.dev")) return true;
    return false;
  } catch {
    return false;
  }
}
__name(isAllowedOrigin, "isAllowedOrigin");
app.use(
  "/api/*",
  cors({
    origin: /* @__PURE__ */ __name((origin, c) => isAllowedOrigin(c, origin) ? origin : c.env.APP_ORIGIN, "origin"),
    credentials: true,
    allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "X-CSRF-Token"],
    maxAge: 86400
  })
);
app.use("/api/*", async (c, next) => {
  const method = c.req.method;
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return next();
  const origin = c.req.header("origin");
  if (origin && !isAllowedOrigin(c, origin)) throw forbidden("Cross-origin request blocked");
  await next();
});
app.use("/api/*", optionalAuth);
app.get(
  "/api/health",
  (c) => c.json({
    ok: true,
    service: "alix-api",
    env: c.env.ENVIRONMENT,
    time: (/* @__PURE__ */ new Date()).toISOString()
  })
);
app.route("/api/auth", auth_default);
app.route("/api/users", users_default);
app.route("/api/posts", postsRouter);
app.route("/api/comments", commentsRouter);
app.route("/api/stories", storiesRouter);
app.route("/api/highlights", highlightsRouter);
app.route("/api/reels", reelsRouter);
const submitReport = registerModeration(app, {
  requireAuth, currentUser, isAdminUser, values, nextId, badRequest, forbidden, notFound,
  conflict, rateLimited, jsonBody, alixPublish, sendWebPush, clientIp, sha256Hex
});
app.post("/api/discovery/feedback", requireAuth, rateLimit({ bucket: "discovery-feedback", limit: 50, windowMs: 60000 }), async (c) => {
  const { id: viewerId } = currentUser(c);
  const body = await jsonBody(c);
  if (!body || !["post", "reel"].includes(body.kind) || !["hide", "watch", "report"].includes(body.action) ||
      typeof body.id !== "string" || !/^[0-9A-Z]{26}$/.test(body.id)) throw badRequest("Invalid feedback");
  if (body.action === "watch" && (body.kind !== "reel" || !Number.isFinite(body.watchedMs) || body.watchedMs < 1000 ||
      !Number.isFinite(body.durationMs) || body.durationMs < 1000)) throw badRequest("Invalid watch time");
  let durationMs = 0;
  if (body.kind === "post") {
    await assertPostVisible(c, body.id, viewerId);
  } else {
    const [row] = await db(c).select({ owner: reels.userId, durationMs: media.durationMs }).from(reels)
      .innerJoin(media, eq(media.id, reels.mediaId)).where(and(eq(reels.id, body.id), publishedContent(reels))).limit(1);
    if (!row || !await canViewOwnerContent(c, viewerId, row.owner)) throw notFound("Reel not found");
    durationMs = row.durationMs || body.durationMs;
  }
  if (body.action === "report") return submitReport(c,body);
  const watched = body.action === "watch" ? Math.round(Math.min(900000, body.watchedMs, durationMs)) : 0;
  const percent = body.action === "watch" ? Math.round(100 * watched / durationMs) : 0;
  await c.env.DB.prepare(`INSERT INTO discovery_feedback(user_id, kind, content_id, hidden, watched_ms, watched_percent, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, kind, content_id) DO UPDATE SET
    hidden = MAX(hidden, excluded.hidden), watched_ms = MAX(watched_ms, excluded.watched_ms),
    watched_percent = MAX(watched_percent, excluded.watched_percent), updated_at = excluded.updated_at`)
    .bind(viewerId, body.kind, body.id, Number(body.action === "hide"), watched, percent, Date.now()).run();
  return c.json({ ok: true });
});

// Groups use conversation membership; ownership always comes from created_by.
const groupDefaults = { send:"member", edit:"admin", invite:"admin", approve:"admin", pin:"admin", announce:"admin", remove:"admin", privacy:"private" };
function groupPolicy(input = {}) {
  const policy = { ...groupDefaults };
  for (const key of Object.keys(policy)) {
    const choices = key === "privacy" ? ["private","approval"] : ["approve","remove"].includes(key) ? ["owner","admin"] : ["owner","admin","member"];
    if (choices.includes(input?.[key])) policy[key] = input[key];
  }
  return policy;
}
async function groupAccess(c, id, uid) {
  const row = await c.env.DB.prepare(`SELECT g.*, p.group_admin, p.is_muted FROM conversations g
    JOIN conversation_participants p ON p.conversation_id=g.id WHERE g.id=? AND g.is_group=1 AND p.user_id=?`).bind(id,uid).first();
  if (!row) throw notFound("Group unavailable");
  const role = row.created_by === uid ? "owner" : row.group_admin ? "admin" : "member";
  const policy = groupPolicy(JSON.parse(row.group_policy));
  const can = {};
  for (const key of Object.keys(groupDefaults)) can[key] = role === "owner" || policy[key] === "member" || (role === "admin" && policy[key] === "admin");
  return {row,role,policy,can};
}
async function communityEvent(c, kind, id, text, options = {}) {
  const uid = currentUser(c).id, db = c.env.DB, group = kind === "conversation";
  const source = group ? "conversation_participants p JOIN conversations g ON g.id=p.conversation_id" : "circle_members p JOIN circle_groups g ON g.id=p.circle_id";
  const recipients = await db.prepare(`SELECT p.user_id, u.username, ${group ? "g.title" : "g.name"} AS name,
    ${group ? "p.is_muted" : "p.muted"} OR COALESCE(n.notify_messages,1)=0 AS silent
    FROM ${source} JOIN users u ON u.id=p.user_id LEFT JOIN notification_preferences n ON n.user_id=p.user_id
    WHERE g.id=? AND p.user_id<>? AND NOT EXISTS (SELECT 1 FROM blocks WHERE
      (blocker_id=p.user_id AND blocked_id=?3) OR (blocker_id=?3 AND blocked_id=p.user_id))`).bind(id,uid,uid).all();
  const rows = recipients.results;
  const alerts=rows.filter(r=>!r.silent && (!options.managers || options.managers.includes(r.user_id)));
  const notices = alerts.map(r => ({
    userId: r.user_id, id: nextId(),
    type: options.mentions?.includes(r.username.toLowerCase()) ? "group_mention" : group ? "group" : "circle",
    text: (r.name + " · " + (options.mentions?.includes(r.username.toLowerCase()) ? "Mentioned you" : text)).slice(0,140)
  }));
  const statements = notices.map(n => db.prepare(`INSERT INTO notifications(id,user_id,actor_id,type,entity_type,entity_id,preview,created_at)
    VALUES(?,?,?,?,?,?,?,?)`).bind(n.id,n.userId,uid,n.type,kind,id,n.text,Date.now()));
  for(let i=0;i<statements.length;i+=50) await db.batch(statements.slice(i,i+50));
  if (!options.message) await alixPublish(c.env,rows.map(r=>r.user_id),group?{type:"group",conversationId:id}:{type:"circle",circleId:id});
  if (statements.length) {
    const ids = alerts.map(r=>r.user_id);
    await Promise.all([
      alixPublish(c.env,ids,{type:"notification"}),
      !options.message ? Promise.all(notices.map(n => sendWebPush(c.env,[n.userId],{kind:"notification",id:n.id,category:n.type}))) : null,
    ]);
  }
}
function emitCommunity(c,...args) {
  c.executionCtx.waitUntil(communityEvent(c,...args).catch(err=>console.error("community_event",err.message)));
}
const groupsRouter = new Hono3();
groupsRouter.use("*",requireAuth);
groupsRouter.use("*",async(c,next)=>{await next(); c.header("Cache-Control","private, no-store");});
const groupWrite = rateLimit({bucket:"group-management",limit:40,windowMs:60000});
async function checkGroupUsers(db, ids, uid) {
  if (!ids.length || ids.length>49 || ids.some(v=>typeof v!=="string" || !/^[0-9A-Z]{26}$/.test(v))) throw badRequest("Pick 1–49 people");
  const valid = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE status='active' AND id IN (${ids.map(()=>"?")})
    AND NOT EXISTS(SELECT 1 FROM blocks WHERE (blocker_id=users.id AND blocked_id=?) OR (blocked_id=users.id AND blocker_id=?))`).bind(...ids,uid,uid).first();
  if (valid.n!==ids.length) throw badRequest("One or more accounts are unavailable");
}
groupsRouter.post("/",groupWrite,async c=>{
  const uid=currentUser(c).id, db=c.env.DB, input=await jsonBody(c);
  const ids=[...new Set(Array.isArray(input.userIds)?input.userIds:[])].filter(v=>v!==uid);
  await checkGroupUsers(db,ids,uid);
  const title=String(input.title||"").trim().slice(0,80)||"New group", id=nextId(), now=Date.now();
  await db.batch([
    db.prepare("INSERT INTO conversations(id,is_group,title,description,group_policy,created_by,last_message_at,created_at) VALUES(?,1,?,?,?,?,?,?)")
      .bind(id,title,String(input.description||"").trim().slice(0,400),JSON.stringify(groupPolicy(input.policy)),uid,now,now),
    ...[uid,...ids].map(person=>db.prepare("INSERT INTO conversation_participants(conversation_id,user_id,joined_at,last_read_at,unread_count) VALUES(?,?,?,?,0)").bind(id,person,now,person===uid?now:null))
  ]);
  emitCommunity(c,"conversation",id,"Added you to the group");
  return c.json({id,title,members:ids.length+1});
});
groupsRouter.post("/request",groupWrite,async c=>{
  const db=c.env.DB,uid=currentUser(c).id,{token}=await jsonBody(c);
  const g=await db.prepare("SELECT id,created_by,group_policy FROM conversations WHERE join_token=? AND is_group=1").bind(String(token||"")).first();
  if(!g || JSON.parse(g.group_policy).privacy!=="approval") throw notFound("Invitation unavailable");
  await checkGroupUsers(db,[uid],g.created_by);
  const inserted=await db.prepare(`INSERT OR IGNORE INTO group_requests(conversation_id,user_id,created_at) SELECT ?,?,? WHERE NOT EXISTS
    (SELECT 1 FROM conversation_participants WHERE conversation_id=? AND user_id=?)`).bind(g.id,uid,Date.now(),g.id,uid).run();
  if(inserted.meta.changes) {
    const managers=await db.prepare("SELECT user_id FROM conversation_participants WHERE conversation_id=? AND group_admin=1").bind(g.id).all();
    emitCommunity(c,"conversation",g.id,"Requested to join",{managers:[g.created_by,...(JSON.parse(g.group_policy).approve==="owner"?[]:managers.results.map(r=>r.user_id))]});
  }
  return c.json({ok:true});
});
groupsRouter.post("/respond",groupWrite,async c=>{
  const uid=currentUser(c).id, {id,accept}=await jsonBody(c),db=c.env.DB;
  if(typeof id!=="string" || typeof accept!=="boolean") throw badRequest("Choose an invitation");
  const invite=await db.prepare("SELECT invited_by FROM group_requests WHERE conversation_id=? AND user_id=? AND invited_by IS NOT NULL").bind(id,uid).first();
  if(!invite)throw notFound("Invitation unavailable");
  if(accept){
    const {can,policy}=await groupAccess(c,id,invite.invited_by);
    if(!can.invite || (policy.privacy==="approval" && !can.approve)) throw forbidden("Ask a manager for a new invitation");
    await checkGroupUsers(db,[uid],invite.invited_by);
    const [added]=await db.batch([
      db.prepare(`INSERT OR IGNORE INTO conversation_participants(conversation_id,user_id,joined_at,unread_count)
        SELECT conversation_id,user_id,?,0 FROM group_requests WHERE conversation_id=? AND user_id=? AND invited_by=?
        AND (SELECT count(*) FROM conversation_participants WHERE conversation_id=?)<50`).bind(Date.now(),id,uid,invite.invited_by,id),
      db.prepare("DELETE FROM group_requests WHERE conversation_id=? AND user_id=? AND EXISTS(SELECT 1 FROM conversation_participants WHERE user_id=? AND conversation_id=?)").bind(id,uid,uid,id)
    ]);
    if(!added.meta.changes)throw conflict("Group full or invitation unavailable");
    emitCommunity(c,"conversation",id,"Joined the group");
  }else await db.prepare("DELETE FROM group_requests WHERE conversation_id=? AND user_id=? AND invited_by IS NOT NULL").bind(id,uid).run();
  return c.json({ok:true});
});
groupsRouter.get("/:id/posts",async c=>{
  const uid=currentUser(c).id,id=c.req.param("id");
  await groupAccess(c,id,uid);
  const cursor=decodeCursor(c.req.query("cursor"));
  const rows=await c.env.DB.prepare(`SELECT m.id,m.body,m.created_at,u.username,u.full_name AS fullName
    FROM messages m LEFT JOIN users u ON u.id=m.sender_id
    WHERE m.conversation_id=?1 AND m.announcement=1 AND m.deleted_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM message_deletions d WHERE d.message_id=m.id AND d.user_id=?2)
      AND (m.created_at,m.id)<(?3,?4)
    ORDER BY m.created_at DESC,m.id DESC LIMIT 31`).bind(id,uid,cursor?.createdAt??Number.MAX_SAFE_INTEGER,cursor?.id??"").all();
  const items=rows.results.slice(0,30),last=items.at(-1);
  return c.json({items,nextCursor:rows.results.length>30?encodeCursor(last.created_at,last.id):null});
});
groupsRouter.get("/:id",async c=>{
  const uid=currentUser(c).id,id=c.req.param("id"), db=c.env.DB;
  const {row,role,policy,can}=await groupAccess(c,id,uid);
  const [people,pins,requests]=await Promise.all([
    db.prepare(`SELECT u.id,u.username,u.full_name,u.is_verified,u.verification_color,v.avatar_media_id,p.group_admin
      FROM conversation_participants p JOIN users u ON u.id=p.user_id LEFT JOIN user_profiles v ON v.user_id=u.id
      WHERE p.conversation_id=? ORDER BY p.joined_at,u.id`).bind(id).all(),
    db.prepare(`SELECT m.id,substr(m.body,1,140) AS body,p.created_at AS at FROM group_pins p JOIN messages m ON m.id=p.message_id
      WHERE p.conversation_id=? AND m.deleted_at IS NULL ORDER BY p.created_at DESC LIMIT 30`).bind(id).all(),
    can.approve?db.prepare("SELECT u.id,u.username FROM group_requests r JOIN users u ON u.id=r.user_id WHERE r.conversation_id=? AND r.invited_by IS NULL ORDER BY r.created_at LIMIT 50").bind(id).all():null
  ]);
  const presence=await alixPresenceMap(c,uid,people.results.map(p=>p.id));
  return c.json({id,title:row.title,isVerified:!!row.is_verified,description:row.description,avatarUrl:row.avatar_url,createdBy:row.created_by,
    createdAt:row.created_at,role,policy,can,isAdmin:role!=="member",muted:!!row.is_muted,pins:pins.results.reverse(),requests:requests?.results||[],
    participants:people.results.map(p=>({id:p.id,username:p.username,fullName:p.full_name,isVerified:!!p.is_verified,badgeColor:p.verification_color,
      avatarUrl:p.avatar_media_id?mediaUrl(p.avatar_media_id)+"?variant=avatar":null,online:!!presence[p.id]?.online,
      role:p.id===row.created_by?"owner":p.group_admin?"admin":"member"}))});
});
groupsRouter.post("/:id/:action",groupWrite,async c=>{
  const uid=currentUser(c).id, id=c.req.param("id"), action=c.req.param("action"), db=c.env.DB;
  const {row,role,can,policy}=await groupAccess(c,id,uid);
  const owner=role==="owner", now=Date.now();
  const requirePermission=allowed=>{if(!allowed) throw forbidden("You don't have permission for that action");};
  const done=(text,data={})=>{
    emitCommunity(c,"conversation",id,text);
    return c.json({ok:true,...data});
  };
  if(action==="photo"){
    requirePermission(can.edit);
    const photo=(await c.req.raw.formData()).get("file");
    const mime = uploadMime(photo?.type).replace(/^image\/jpg$/, "image/jpeg");
    if (!photo?.size || photo.size > 5242880 || !/^image\/(png|jpeg|webp)$/.test(mime) ||
        !matchesUploadHeader(await uploadHeader(photo), mime)) throw badRequest("Choose a PNG, JPEG or WebP under 5 MB");
    const scan = await scanUpload(c.env, c.env.UPLOAD_SCANNER ? photo.stream() : null, mime);
    if (scan !== 204) return c.json({ error: { message: scanUploadError(scan) } }, scan);
    const mediaId=nextId(), key="groups/"+id+"/avatar-"+mediaId, avatarUrl="/media/"+mediaId+"?variant=avatar";
    await c.env.MEDIA.put(key,photo.stream(),{httpMetadata:{contentType:mime}});
    await db.batch([
      db.prepare("INSERT INTO media(id,owner_id,kind,purpose,r2_key,mime_type,size_bytes,status,visibility,created_at) VALUES(?,?,'image','avatar',?,?,?,'ready','private',?)").bind(mediaId,uid,key,mime,photo.size,now),
      db.prepare("UPDATE conversations SET avatar_url=? WHERE id=?").bind(avatarUrl,id)
    ]);
    return done("Changed the group photo",{avatarUrl});
  }
  const input=await jsonBody(c), target=String(input.userId||"");
  if(action==="title" || action==="settings"){
    if(input.policy!==undefined) requirePermission(owner || role==="admin");
    if(input.title!==undefined || input.description!==undefined) requirePermission(can.edit);
    const title=String(input.title??row.title).trim().slice(0,80);
    if(!title) throw badRequest("Enter a group name");
    const next=groupPolicy({...policy,...input.policy});
    if(!owner) for(const key of Object.keys(policy)) {
      if(next[key]!==policy[key] && (policy[key]==="owner" || next[key]==="owner")) throw forbidden("Only the owner can change owner rules");
    }
    await db.prepare("UPDATE conversations SET title=?,description=?,group_policy=?,join_token=CASE WHEN ?='private' THEN NULL ELSE join_token END WHERE id=?")
      .bind(title,String(input.description??row.description).trim().slice(0,400),JSON.stringify(next),next.privacy,id).run();
    return done("Updated group information",{title});
  }
  if(action==="link"){
    requirePermission(can.invite && policy.privacy==="approval");
    const link=await db.prepare("UPDATE conversations SET join_token=COALESCE(join_token,?) WHERE id=? RETURNING join_token").bind(crypto.randomUUID(),id).first();
    return c.json({token:link.join_token});
  }
  if(action==="pin"){
    requirePermission(can.pin);
    const mid=String(input.messageId||"");
    if(input.pinned===true){
      const changed=await db.prepare(`INSERT OR IGNORE INTO group_pins SELECT conversation_id,id,? FROM messages
        WHERE conversation_id=? AND id=? AND deleted_at IS NULL`).bind(now,id,mid).run();
      if(!changed.meta.changes) throw conflict("Message unavailable or already pinned");
    } else await db.prepare("DELETE FROM group_pins WHERE conversation_id=? AND message_id=?").bind(id,mid).run();
    await alixPublish(c.env,await alixConversationPeers(c,id,uid),{type:"group",conversationId:id});
    return c.json({ok:true});
  }
  if(action==="delete"){
    requirePermission(owner);
    await alixPublish(c.env,await alixConversationPeers(c,id,uid),{type:"group",conversationId:id,removed:true});
    await db.batch([
      db.prepare("DELETE FROM group_requests WHERE conversation_id=?").bind(id),
      db.prepare("DELETE FROM conversation_participants WHERE conversation_id=?").bind(id),
      db.prepare("UPDATE conversations SET join_token=NULL,avatar_url=NULL,is_group=0,title=NULL WHERE id=?").bind(id)
    ]);
    return c.json({ok:true});
  }
  if(action==="invite"){
    requirePermission(can.invite && (policy.privacy==="private" || can.approve));
    await checkGroupUsers(db,[target],uid);
    const sent=await db.prepare(`INSERT OR IGNORE INTO group_requests(conversation_id,user_id,invited_by,created_at)
      SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM conversation_participants WHERE conversation_id=? AND user_id=?)`).bind(id,target,uid,now,id,target).run();
    if(!sent.meta.changes)throw conflict("Already joined or invitation pending");
    await notify(c,{userId:target,actorId:uid,type:"group_invitation",entityType:"inbox",entityId:id,preview:"Invited you to "+row.title});
    await alixPublish(c.env,[target],{type:"group",conversationId:id});
    return c.json({ok:true});
  }
  if(action==="deny"){
    requirePermission(can.approve);
    await db.prepare("DELETE FROM group_requests WHERE conversation_id=? AND user_id=? AND invited_by IS NULL").bind(id,target).run();
    return c.json({ok:true});
  }
  if(action==="members" || action==="approve"){
    requirePermission(action==="approve"?can.approve:can.invite && (policy.privacy==="private" || can.approve));
    await checkGroupUsers(db,[target],uid);
    const [added]=await db.batch([
      db.prepare(`INSERT OR IGNORE INTO conversation_participants(conversation_id,user_id,joined_at,unread_count)
        SELECT ?,?,?,0 WHERE (SELECT count(*) FROM conversation_participants WHERE conversation_id=?)<50
        AND (?='members' OR EXISTS(SELECT 1 FROM group_requests WHERE conversation_id=? AND user_id=? AND invited_by IS NULL))`).bind(id,target,now,id,action,id,target),
      db.prepare("DELETE FROM group_requests WHERE conversation_id=? AND user_id=? AND EXISTS(SELECT 1 FROM conversation_participants WHERE conversation_id=? AND user_id=?)").bind(id,target,id,target)
    ]);
    if(!added.meta.changes) throw conflict("Already a member, request unavailable or group full");
    return done("Added a member",{userId:target});
  }
  const person=action==="leave"?uid:target;
  const member=await db.prepare("SELECT group_admin FROM conversation_participants WHERE conversation_id=? AND user_id=?").bind(id,person).first();
  if(!member || person===row.created_by) throw badRequest("Transfer ownership before removing the owner");
  if(action==="role" || action==="transfer"){
    requirePermission(owner);
    if(action==="transfer") {
      await db.batch([
        db.prepare("UPDATE conversations SET created_by=? WHERE id=? AND created_by=?").bind(person,id,uid),
        db.prepare("UPDATE conversation_participants SET group_admin=0 WHERE conversation_id=? AND user_id IN (?,?)").bind(id,uid,person)
      ]);
    } else {
      if(!["admin","member"].includes(input.role)) throw badRequest("Invalid role");
      await db.prepare("UPDATE conversation_participants SET group_admin=? WHERE conversation_id=? AND user_id=?").bind(Number(input.role==="admin"),id,person).run();
    }
    return done(action==="transfer"?"Transferred ownership":"Changed a member’s role");
  }
  if(action==="remove" || action==="leave"){
    requirePermission(person===uid || (can.remove && (!member.group_admin || owner)));
    await db.prepare("DELETE FROM conversation_participants WHERE conversation_id=? AND user_id=? AND user_id<>(SELECT created_by FROM conversations WHERE id=?)").bind(id,person,id).run();
    await db.prepare("DELETE FROM group_requests WHERE conversation_id=? AND invited_by=?").bind(id,person).run();
    await alixPublish(c.env,[person],{type:"group",conversationId:id,removed:true});
    return done(action==="leave"?"Left the group":"Removed a member",{left:person===uid,removed:person});
  }
  throw notFound("Unknown group action");
});
app.route("/api/chat/groups",groupsRouter);


app.route("/api/conversations", conversationsRouter);
app.route("/api/media", uploads_default);
app.route("/api/search", search_default);
app.route("/api/settings", settingsRouter);
var presenceRouter = new Hono3();
var PRESENCE_ONLINE_MS = 25 * 1e3;
presenceRouter.use("*", requireAuth);
presenceRouter.post("/heartbeat", async (c) => {
  const user = currentUser(c);
  const nowMs = Date.now();
  await c.env.DB.prepare(
    `INSERT INTO user_presence (user_id, status, last_seen_at, updated_at) VALUES (?, 'online', ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET status = 'online', last_seen_at = excluded.last_seen_at, updated_at = excluded.updated_at`
  ).bind(user.id, nowMs, nowMs).run();
  return c.json({ ok: true, nextHeartbeatMs: PRESENCE_ONLINE_MS });
});
presenceRouter.post("/offline", async (c) => {
  const user = currentUser(c);
  const nowMs = Date.now();
  await c.env.DB.prepare(
    `INSERT INTO user_presence (user_id, status, last_seen_at, updated_at) VALUES (?, 'offline', ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET status = 'offline', last_seen_at = excluded.last_seen_at, updated_at = excluded.updated_at`
  ).bind(user.id, nowMs, nowMs).run();
  return c.json({ ok: true });
});
presenceRouter.get("/", async (c) => {
  const user = currentUser(c);
  const ids = (c.req.query("user_ids") || "").split(",").map((id) => id.trim()).filter(Boolean).slice(0, 100);
  const users = await alixPresenceMap(c, user.id, ids);
  return c.json({ ok: true, users });
});
app.route("/api/presence", presenceRouter);
app.get("/api/realtime", requireAuth, async (c) => {
  const user = currentUser(c);
  if ((c.req.header("upgrade") || "").toLowerCase() !== "websocket") {
    return c.text("Expected websocket upgrade", 426);
  }
  const stub = c.env.PRESENCE.get(c.env.PRESENCE.idFromName(user.id));
  const upstream = new Request("https://presence.internal/ws", {
    headers: { Upgrade: "websocket", "x-alix-user-id": user.id }
  });
  return stub.fetch(upstream);
});
app.route("/api/notifications", notificationsRouter);

app.get("/api/push/config", requireAuth, async (c) => {
  const keys = pushKeys(c.env);
  const user = currentUser(c);
  const active = keys && await c.env.DB.prepare("SELECT 1 FROM web_push_subscriptions WHERE session_id=? LIMIT 1").bind(user.sessionId).first();
  return c.json({ publicKey: keys?.publicKey ?? null, active: !!active, accountId: user.id }, 200, { "Cache-Control": "private, no-store" });
});
const webPushLimit = rateLimit({ bucket: "web-push", limit: 15, windowMs: 60000, key: (c) => currentUser(c).id });
const pushPreferenceColumns = {
  messages: "messages", likes: "likes", comments: "comments", stories: "stories",
  mentions: "mentions", follows: "follows", communities: "communities",
  announcements: "announcements", sound: "sound", messagePreviews: "message_previews"
};
app.get("/api/push/preferences", requireAuth, async (c) => {
  const user = currentUser(c);
  const row = await c.env.DB.prepare("SELECT * FROM web_push_preferences WHERE user_id=?").bind(user.id).first();
  const preferences = Object.fromEntries(Object.entries(pushPreferenceColumns).map(([key, column]) =>
    [key, row ? Boolean(row[column]) : key !== "messagePreviews"]));
  return c.json({ preferences }, 200, { "Cache-Control": "private, no-store" });
});
app.patch("/api/push/preferences", requireAuth, webPushLimit, async (c) => {
  const user = currentUser(c), body = await jsonBody(c);
  const entries = body && typeof body === "object" && !Array.isArray(body) ? Object.entries(body) : [];
  if (!entries.length || entries.some(([key, value]) => !Object.hasOwn(pushPreferenceColumns, key) || typeof value !== "boolean")) {
    throw badRequest("Invalid browser notification preferences");
  }
  const columns = entries.map(([key]) => pushPreferenceColumns[key]);
  const args = entries.map(([, value]) => Number(value));
  await c.env.DB.prepare(`INSERT INTO web_push_preferences (user_id,updated_at,${columns.join(",")})
    VALUES (?, ?, ${columns.map(() => "?").join(",")}) ON CONFLICT(user_id) DO UPDATE SET
    updated_at=excluded.updated_at,${columns.map(col => col+"=excluded."+col).join(",")}`)
    .bind(user.id,Date.now(),...args).run();
  return c.body(null, 204, { "Cache-Control": "private, no-store" });
});
app.post("/api/push/status", requireAuth, webPushLimit, async (c) => {
  const user = currentUser(c), body = await jsonBody(c), endpoint = pushEndpoint(body?.endpoint);
  if (!endpoint) throw badRequest("Invalid push subscription");
  const row = await c.env.DB.prepare("SELECT 1 FROM web_push_subscriptions WHERE endpoint=? AND user_id=? AND session_id=?")
    .bind(endpoint,user.id,user.sessionId).first();
  return c.json({active: Boolean(row), deviceId: await sha256Hex(endpoint)}, 200, { "Cache-Control": "private, no-store" });
});
app.get("/api/push/browser-devices", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await c.env.DB.prepare(`SELECT p.endpoint, p.session_id, p.updated_at, s.user_agent
    FROM web_push_subscriptions p JOIN sessions s ON s.id=p.session_id AND s.user_id=p.user_id
    WHERE p.user_id=? AND s.revoked_at IS NULL AND s.expires_at>?
    ORDER BY p.updated_at DESC`).bind(user.id,Date.now()).all();
  const items = await Promise.all((rows.results || []).map(async row => ({
    id: await sha256Hex(row.endpoint),
    currentSession: row.session_id === user.sessionId,
    lastUpdated: row.updated_at,
    device: /iPhone|iPad|iPod/i.test(row.user_agent || "") ? "iPhone or iPad" :
      /Android/i.test(row.user_agent || "") ? "Android browser" : "Web browser"
  })));
  return c.json({items}, 200, { "Cache-Control": "private, no-store" });
});
app.delete("/api/push/browser-devices/:id", requireAuth, webPushLimit, async (c) => {
  const user = currentUser(c), id = c.req.param("id");
  if (!/^[a-f0-9]{64}$/.test(id)) throw notFound("Device not found");
  const rows = await c.env.DB.prepare("SELECT endpoint FROM web_push_subscriptions WHERE user_id=?").bind(user.id).all();
  let removed = false;
  for (const row of rows.results || []) if (await sha256Hex(row.endpoint) === id) {
    const result = await c.env.DB.prepare("DELETE FROM web_push_subscriptions WHERE endpoint=? AND user_id=?").bind(row.endpoint,user.id).run();
    removed = !!result.meta.changes; break;
  }
  if (!removed) throw notFound("Device not found");
  return c.body(null, 204);
});

app.post("/api/push/subscriptions", requireAuth, webPushLimit, async (c) => {
  if (!pushKeys(c.env)) throw badRequest("Browser push is unavailable");
  const user = currentUser(c);
  const accountGuard = c.req.header("X-Alix-Account");
  if (accountGuard && accountGuard !== user.id) throw conflict("The active account has changed");
  const body = await jsonBody(c);
  const endpoint = pushEndpoint(body?.endpoint);
  const { p256dh, auth: authKey } = body?.keys ?? {};
  if (!endpoint || typeof p256dh !== "string" || !/^B[A-Za-z0-9_-]{86}$/.test(p256dh) ||
      typeof authKey !== "string" || !/^[A-Za-z0-9_-]{22}$/.test(authKey)) throw badRequest("Invalid push subscription");
  const [result] = await c.env.DB.batch([
    c.env.DB.prepare(`INSERT INTO web_push_subscriptions(endpoint,user_id,session_id,p256dh,auth,updated_at)
       VALUES (?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET
         user_id=excluded.user_id,session_id=excluded.session_id,p256dh=excluded.p256dh,auth=excluded.auth,updated_at=excluded.updated_at
       WHERE web_push_subscriptions.p256dh=excluded.p256dh AND web_push_subscriptions.auth=excluded.auth`)
      .bind(endpoint, user.id, user.sessionId, p256dh, authKey, Date.now()),
    c.env.DB.prepare(`DELETE FROM web_push_subscriptions
       WHERE user_id=? AND endpoint IN (SELECT endpoint FROM web_push_subscriptions WHERE user_id=?
         ORDER BY (endpoint=?) DESC,updated_at DESC,endpoint LIMIT -1 OFFSET 8)`)
      .bind(user.id, user.id, endpoint)
  ]);
  if (!result.meta.changes) throw conflict("Could not register this browser subscription");
  return c.body(null, 204);
});
app.delete("/api/push/subscriptions", requireAuth, webPushLimit, async (c) => {
  const user = currentUser(c);
  const accountGuard = c.req.header("X-Alix-Account");
  if (accountGuard && accountGuard !== user.id) throw conflict("The active account has changed");
  const body = await jsonBody(c);
  const endpoint = pushEndpoint(body?.endpoint);
  if (!endpoint) throw badRequest("Invalid push subscription");
  await c.env.DB.prepare("DELETE FROM web_push_subscriptions WHERE endpoint=? AND session_id=?").bind(endpoint, user.sessionId).run();
  return c.body(null, 204);
});

async function detachBrowserPush(c) {
  const sessionId = c.get("user")?.sessionId;
  if (sessionId && pushKeys(c.env)) {
    await c.env.DB.prepare("DELETE FROM web_push_subscriptions WHERE session_id=?").bind(sessionId).run();
  }
}
app.route("/api/verification", verificationRouter);
var adminRouter = new Hono3();
adminRouter.get("/users", requireAuth, async (c) => {
  const adminUser = currentUser(c);
  if (!isAdminUser(c.env, adminUser)) throw forbidden("Only ALIX admins can list users");
  const rows = await db(c).select({
    id: users.id,
    username: users.username,
    email: users.email,
    fullName: users.fullName,
    status: users.status,
    isPrivate: users.isPrivate,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor,
    avatarMediaId: userProfiles.avatarMediaId,
    followersCount: users.followersCount,
    followingCount: users.followingCount,
    postsCount: users.postsCount,
    createdAt: users.createdAt,
    requestId: verificationRequests.id,
    requestStatus: verificationRequests.status,
    reason: verificationRequests.reason,
    links: verificationRequests.links,
    requestCreatedAt: verificationRequests.createdAt
  }).from(users).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).leftJoin(verificationRequests, eq(verificationRequests.userId, users.id)).orderBy(desc(users.createdAt)).limit(500);
  return c.json(rows.map((row) => ({
    id: row.id,
    username: row.username,
    email: row.email,
    fullName: row.fullName,
    status: row.status,
    isPrivate: Boolean(row.isPrivate),
    isVerified: Boolean(row.isVerified),
    badgeColor: row.verificationColor,
    avatarUrl: avatarUrl(row.avatarMediaId ?? null),
    stats: { posts: row.postsCount ?? 0, followers: row.followersCount ?? 0, following: row.followingCount ?? 0 },
    createdAt: row.requestCreatedAt ?? row.createdAt,
    requestId: row.requestId ?? null,
    verificationStatus: row.requestStatus ?? null,
    reason: row.reason ?? null,
    links: row.links ?? null
  })));
});
adminRouter.get("/registration-failures", requireAuth, async (c) => {
  const admin = currentUser(c);
  if (!isAdminUser(c.env, admin)) throw forbidden("Only ALIX admins can view registration failures");
  const rawCursor = c.req.query("cursor");
  const cursor = decodeCursor(rawCursor);
  if (rawCursor && !cursor) throw badRequest("Invalid cursor");
  const where = [eq(auditLogs.action, "registration.failed")];
  if (cursor) where.push(or(lt(auditLogs.createdAt, cursor.createdAt), and(eq(auditLogs.createdAt, cursor.createdAt), lt(auditLogs.id, cursor.id))));
  const rows = await db(c).select({ id: auditLogs.id, meta: auditLogs.meta, createdAt: auditLogs.createdAt })
    .from(auditLogs).where(and(...where)).orderBy(desc(auditLogs.createdAt), desc(auditLogs.id)).limit(31);
  const page = rows.slice(0, 30), last = page[page.length - 1];
  c.header("Cache-Control", "no-store");
  return c.json({ items: page.map((row) => {
    let meta = {};
    try { meta = JSON.parse(row.meta || "{}"); } catch {}
    return { id: row.id, createdAt: new Date(row.createdAt).toISOString(), source: meta.source || "server", reason: meta.reason || "server_error", fields: Array.isArray(meta.fields) ? meta.fields.filter((field) => registrationFailureFields.includes(field)) : [], issues: Array.isArray(meta.issues) ? meta.issues.filter((issue) => registrationFailureIssues.includes(issue)) : [], requestId: meta.requestId || null };
  }), nextCursor: rows.length > 30 && last ? encodeCursor(last.createdAt, last.id) : null });
});
const communityTargets = {
  circles: { table: "circle_groups", name: "name", active: "deleted_at IS NULL", event: "circle" },
  groups: { table: "conversations", name: "title", active: "is_group=1", event: "conversation" },
};
adminRouter.get("/communities/:kind", requireAuth, async c => {
  if (!isAdminUser(c.env,currentUser(c))) throw forbidden("Only ALIX admins can review communities");
  const t=Object.hasOwn(communityTargets,c.req.param("kind")) && communityTargets[c.req.param("kind")];
  if (!t) throw notFound("Community type unavailable");
  const q=(c.req.query("q")||"").trim().slice(0,80).toLowerCase();
  const {results}=await c.env.DB.prepare(`SELECT id,${t.name} AS name, is_verified AS isVerified FROM ${t.table}
    WHERE ${t.active} AND (instr(lower(${t.name}),?1)>0 OR lower(id)=?1 OR ?1='') ORDER BY created_at DESC,id DESC LIMIT 50`).bind(q).all();
  return c.json({items:results});
});
adminRouter.post("/communities/:kind/:id/verify", requireAuth, groupWrite, async c => {
  const admin=currentUser(c);
  if (!isAdminUser(c.env,admin)) throw forbidden("Only ALIX admins can verify communities");
  const t=Object.hasOwn(communityTargets,c.req.param("kind")) && communityTargets[c.req.param("kind")];
  if (!t) throw notFound("Community type unavailable");
  const id=c.req.param("id"), body=await jsonBody(c);
  const verified=body?.verified;
  if (typeof verified!=="boolean") throw badRequest("verified must be true or false");
  const row=await c.env.DB.prepare(`UPDATE ${t.table} SET is_verified=? WHERE id=? AND ${t.active}
      RETURNING id,${t.name} AS name,is_verified AS isVerified`).bind(Number(verified),id).first();
  if (!row) throw notFound("Community unavailable");
  await audit(c,{action:"admin.community.verify",actorId:admin.id,entityType:t.event,entityId:id,meta:{verified}});
  emitCommunity(c,t.event,id,"Verification updated");
  return c.json({item:row});
});
adminRouter.post("/users/:id/verify", requireAuth, async (c) => {
  const adminUser = currentUser(c);
  if (!isAdminUser(c.env, adminUser)) throw forbidden("Only ALIX admins can verify users");
  let body = {};
  try { body = await c.req.json(); } catch (e) { body = {}; }
  if (typeof body.verified !== "boolean") throw badRequest("verified must be true or false");
  const conn = db(c);
  const id2 = c.req.param("id");
  const [target] = await conn.select({ id: users.id, username: users.username, verificationColor: users.verificationColor }).from(users).where(eq(users.id, id2)).limit(1);
  if (!target) throw notFound("User not found");
  await conn.update(users).set({ isVerified: body.verified, verificationColor: body.verified ? target.verificationColor ?? "blue" : target.verificationColor, updatedAt: Date.now() }).where(eq(users.id, id2));
  await audit(c, { action: "admin.user.verify", actorId: adminUser.id, entityType: "user", entityId: id2, meta: { username: target.username, verified: body.verified } });
  return c.json({ ok: true, user: { id: id2, username: target.username, isVerified: body.verified, badgeColor: target.verificationColor ?? "blue" } });
});
adminRouter.post("/users/:id/badge-color", requireAuth, async (c) => {
  const adminUser = currentUser(c);
  if (!isAdminUser(c.env, adminUser)) throw forbidden("Only ALIX admins can set badge colours");
  let body = {};
  try { body = await c.req.json(); } catch (e) { body = {}; }
  const colors = ["blue", "gold", "green", "violet", "red", "pink", "orange", "teal", "cyan", "lime", "silver", "indigo", "purple", "rose", "amber", "emerald", "black"];
  const rawColor = typeof body.color === "string" ? body.color.trim() : "";
  const colorValue = rawColor.startsWith("#") ? rawColor.toLowerCase() : rawColor.toLowerCase();
  if (!colors.includes(colorValue) && !/^#[0-9a-f]{6}$/.test(colorValue)) {
    throw badRequest("Pick a badge colour or a 6-digit hex colour");
  }
  body.color = colorValue;
  const conn = db(c);
  const id2 = c.req.param("id");
  const [target] = await conn.select({ id: users.id, username: users.username }).from(users).where(eq(users.id, id2)).limit(1);
  if (!target) throw notFound("User not found");
  await conn.update(users).set({ verificationColor: body.color, updatedAt: Date.now() }).where(eq(users.id, id2));
  await audit(c, { action: "admin.user.badge_color", actorId: adminUser.id, entityType: "user", entityId: id2, meta: { username: target.username, color: body.color } });
  return c.json({ ok: true, user: { id: id2, username: target.username, badgeColor: body.color } });
});
app.route("/api/admin", adminRouter);
app.route("/media", media_default);
// src/routes/calls.ts — ALIX voice/video calls on Cloudflare Realtime (SFU).
// Restored: the browser keeps posting to these routes, but the deployed API
// bundle lost them, so every call returned 404.
var ALIX_SFU_APP_ID = "dda38b97842632e63e8a0435f617919a";
var ALIX_RING_TIMEOUT_MS = 100 * 1e3;
var ALIX_ACTIVE_STATUSES = ["ringing", "active"];

async function alixSfuRequest(env, path, method, body) {
  var secret = env.CALLS_APP_SECRET;
  if (!secret) throw new AppError(503, API_ERROR_CODES.INTERNAL, "Calls are not configured on the API");
  var headers = { Authorization: "Bearer " + secret };
  if (body) headers["content-type"] = "application/json";
  var res = await fetch(
    "https://rtc.live.cloudflare.com/v1/apps/" + (env.CALLS_APP_ID || ALIX_SFU_APP_ID) + path,
    { method: method || "GET", headers, body: body ? JSON.stringify(body) : void 0 }
  );
  var data = null;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }
  if (!res.ok) {
    var message = data && (data.errorDescription || data.error && data.error.message || data.message) || "Call service error " + res.status;
    throw new AppError(502, API_ERROR_CODES.INTERNAL, message);
  }
  return data || {};
}
__name(alixSfuRequest, "alixSfuRequest");

async function alixEmitCall(env, userIds, event) {
  var unique = [...new Set((userIds || []).filter(Boolean))];
  await Promise.all(unique.map(async (userId) => {
    try {
      var stub = env.PRESENCE.get(env.PRESENCE.idFromName(userId));
      await stub.fetch("https://presence.internal/push", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(event)
      });
    } catch (e) {
    }
  }));
}
__name(alixEmitCall, "alixEmitCall");

async function alixCallPayload(env, callId) {
  var call = await env.DB.prepare(
    "SELECT id, conversation_id, caller_id, call_type, is_group, status, created_at, answered_at, ended_at, duration_seconds FROM calls WHERE id = ?1"
  ).bind(callId).first();
  if (!call) return null;
  var parts = await env.DB.prepare(
    `SELECT cp.user_id, cp.status, cp.joined_at, cp.left_at,
            u.username, u.full_name, u.is_verified, u.verification_color,
            up.avatar_media_id
       FROM call_participants cp
       JOIN users u ON u.id = cp.user_id
       LEFT JOIN user_profiles up ON up.user_id = cp.user_id
      WHERE cp.call_id = ?1`
  ).bind(callId).all();
  var tracks = await env.DB.prepare(
    "SELECT user_id, kind, track_name, session_id FROM call_tracks WHERE call_id = ?1"
  ).bind(callId).all();
  return {
    id: call.id,
    conversationId: call.conversation_id,
    callerId: call.caller_id,
    callType: call.call_type,
    isGroup: Boolean(call.is_group),
    status: call.status,
    createdAt: call.created_at,
    answeredAt: call.answered_at ?? null,
    endedAt: call.ended_at ?? null,
    durationSeconds: call.duration_seconds ?? 0,
    participants: (parts.results || []).map((p) => ({
      userId: p.user_id,
      status: p.status,
      joinedAt: p.joined_at ?? null,
      leftAt: p.left_at ?? null,
      user: {
        id: p.user_id,
        username: p.username,
        fullName: p.full_name,
        avatarUrl: p.avatar_media_id ? "/media/" + p.avatar_media_id + "?variant=avatar" : null,
        isVerified: Boolean(p.is_verified),
        badgeColor: p.verification_color || "blue"
      }
    })),
    tracks: (tracks.results || []).map((t) => ({
      userId: t.user_id,
      kind: t.kind,
      trackName: t.track_name,
      sessionId: t.session_id
    }))
  };
}
__name(alixCallPayload, "alixCallPayload");

async function alixCallMember(env, callId, userId) {
  return env.DB.prepare(
    "SELECT user_id, status FROM call_participants WHERE call_id = ?1 AND user_id = ?2"
  ).bind(callId, userId).first();
}
__name(alixCallMember, "alixCallMember");

async function alixCallParticipantIds(env, callId) {
  var rows = await env.DB.prepare(
    "SELECT user_id FROM call_participants WHERE call_id = ?1"
  ).bind(callId).all();
  return (rows.results || []).map((r) => r.user_id);
}
__name(alixCallParticipantIds, "alixCallParticipantIds");

async function alixEndCall(env, callId, actorId, reason, ctx) {
  const endedAt = Date.now();
  // Batch atomically: only real, unanswered invitations at the point of ending count.
  const [missed, ended] = await env.DB.batch([
    env.DB.prepare(`INSERT INTO notifications(id,user_id,actor_id,type,entity_type,entity_id,preview,dedupe_key,created_at)
      SELECT upper(hex(randomblob(13))), cp.user_id, c.caller_id, 'missed_call', 'call', c.id,
        CASE WHEN c.call_type='video' THEN 'Missed video call' ELSE 'Missed voice call' END,
        'missed-call:' || c.id, ?1
      FROM calls c JOIN call_participants cp ON cp.call_id=c.id
      JOIN users u ON u.id=cp.user_id AND u.status='active'
      JOIN conversation_participants cm ON cm.conversation_id=c.conversation_id AND cm.user_id=cp.user_id
      LEFT JOIN notification_preferences np ON np.user_id=cp.user_id
      WHERE c.id=?2 AND c.status IN ('ringing','active')
        AND (?3=0 OR (c.status='ringing' AND c.created_at < ?4)) AND cp.user_id != c.caller_id
        AND cp.status='invited' AND cp.joined_at IS NULL AND cm.is_muted=0 AND COALESCE(np.notify_messages,1)=1
      ON CONFLICT DO NOTHING RETURNING id,user_id`).bind(endedAt, callId, Number(reason === "timeout"), endedAt - ALIX_RING_TIMEOUT_MS),
    env.DB.prepare(`UPDATE calls SET status='ended',ended_at=?1,
       duration_seconds=CASE WHEN answered_at IS NULL THEN 0 ELSE MAX(0, (?1-answered_at)/1000) END
       WHERE id=?2 AND status != 'ended' AND (?3=0 OR (status='ringing' AND created_at < ?4))`)
      .bind(endedAt, callId, Number(reason === "timeout"), endedAt - ALIX_RING_TIMEOUT_MS),
    env.DB.prepare(`UPDATE call_participants SET status=CASE WHEN status='declined' THEN status ELSE 'left' END,
       left_at=COALESCE(left_at,?1) WHERE call_id=?2
         AND EXISTS (SELECT 1 FROM calls WHERE id=?2 AND status='ended' AND ended_at=?1)`).bind(endedAt, callId),
    env.DB.prepare("DELETE FROM call_tracks WHERE call_id=?2 AND EXISTS (SELECT 1 FROM calls WHERE id=?2 AND status='ended' AND ended_at=?1)").bind(endedAt, callId)
  ]);
  if (!ended.meta.changes) return;
  const ids = await alixCallParticipantIds(env, callId);
  const publish = Promise.all([
    alixEmitCall(env, ids.filter((id) => id !== actorId), { type: "call", event: "ended", callId }),
    ...missed.results.map((row) => alixPublish(env, [row.user_id], { type: "notification", notificationId: row.id })),
    sendWebPush(env, missed.results.map((row) => row.user_id), { kind: "missed_call", id: callId })
  ]);
  if (ctx) ctx.waitUntil(publish);
  else await publish;
}
__name(alixEndCall, "alixEndCall");

var alixCallsRouter = new Hono3();
alixCallsRouter.use("*", requireAuth);

// POST /api/calls — start a call from a conversation.
alixCallsRouter.post("/", async (c) => {
  var user = currentUser(c);
  var body = await c.req.json().catch(() => ({}));
  var preparing = body.prepare === true;
  var conversationId = typeof body.conversationId === "string" ? body.conversationId : "";
  var callType = body.callType === "voice" ? "voice" : "video";
  var participantIds = Array.isArray(body.participantIds)
    ? [...new Set(body.participantIds.filter((id) => typeof id === "string" && id && id !== user.id))]
    : [];
  if (!conversationId) throw badRequest("conversationId is required");
  if (participantIds.length === 0) throw badRequest("Nobody to call");
  await assertMember(c, conversationId, user.id);
  var placeholders = participantIds.map((_, i) => "?" + (i + 2)).join(",");
  var memberRows = await c.env.DB.prepare(
    "SELECT user_id FROM conversation_participants WHERE conversation_id = ?1 AND user_id IN (" + placeholders + ")"
  ).bind(conversationId, ...participantIds).all();
  var members = new Set((memberRows.results || []).map((r) => r.user_id));
  participantIds = participantIds.filter((id) => members.has(id));
  if (participantIds.length === 0) throw badRequest("Nobody to call");
  var active = await c.env.DB.prepare(
    `SELECT c.id FROM calls c
       JOIN call_participants cp ON cp.call_id = c.id
      WHERE cp.user_id = ?1 AND cp.status IN ('invited','joined') AND (c.status IN ('ringing','active') OR (c.status = 'preparing' AND c.created_at > ?2))
      ORDER BY c.created_at DESC LIMIT 1`
  ).bind(user.id, Date.now() - ALIX_RING_TIMEOUT_MS).first();
  if (active) throw new AppError(409, API_ERROR_CODES.CONFLICT, "You are already in a call");
  var id = nextId();
  var now = Date.now();
  var statements = [
    c.env.DB.prepare(
      "INSERT INTO calls (id, conversation_id, caller_id, call_type, is_group, status, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)"
    ).bind(id, conversationId, user.id, callType, participantIds.length > 1 ? 1 : 0, preparing ? "preparing" : "ringing", now),
    c.env.DB.prepare(
      "INSERT INTO call_participants (call_id, user_id, status, joined_at) VALUES (?1, ?2, 'joined', ?3)"
    ).bind(id, user.id, now)
  ];
  participantIds.forEach((pid) => {
    statements.push(
      c.env.DB.prepare(
        "INSERT INTO call_participants (call_id, user_id, status) VALUES (?1, ?2, 'invited')"
      ).bind(id, pid)
    );
  });
  await c.env.DB.batch(statements);
  var payload = await alixCallPayload(c.env, id);
  if (!preparing) {
    c.executionCtx.waitUntil(sendWebPush(c.env, participantIds, { kind: "incoming_call", id, video: callType === "video" }, conversationId));
    await alixEmitCall(c.env, participantIds, { type: "call", event: "incoming", callId: id, call: payload });
  }
  return c.json({ call: payload }, 201);
});

// Publish the caller's audio before making the invitation visible to recipients.
alixCallsRouter.post("/:id/ring", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  var call = await alixCallPayload(c.env, id);
  if (!call || call.callerId !== user.id) throw notFound("Call not found");
  if (call.status === "ringing" || call.status === "active") return c.json({ call });
  if (call.status !== "preparing" || Date.now() - call.createdAt > ALIX_RING_TIMEOUT_MS) throw badRequest("This call has expired");
  if (!call.tracks.some((track) => track.userId === user.id && track.kind === "audio")) throw badRequest("Caller audio is not ready");
  var changed = await c.env.DB.prepare(
    "UPDATE calls SET status = 'ringing', created_at = ?1 WHERE id = ?2 AND status = 'preparing'"
  ).bind(Date.now(), id).run();
  var payload = await alixCallPayload(c.env, id);
  if (changed.meta.changes && payload.status === "ringing") {
    var invitees = payload.participants.filter((p) => p.status === "invited").map((p) => p.userId);
    c.executionCtx.waitUntil(sendWebPush(c.env, invitees, { kind: "incoming_call", id, video: call.callType === "video" }, call.conversationId));
    await alixEmitCall(c.env, invitees, { type: "call", event: "incoming", callId: id, call: payload });
  }
  return c.json({ call: payload });
});

// GET /api/calls/active — lets a reloaded app re-attach to its call.
alixCallsRouter.get("/active", async (c) => {
  var user = currentUser(c);
  var row = await c.env.DB.prepare(
    `SELECT c.id FROM calls c
       JOIN call_participants cp ON cp.call_id = c.id
      WHERE cp.user_id = ?1 AND cp.status IN ('invited','joined') AND c.status IN ('ringing','active')
      ORDER BY c.created_at DESC LIMIT 1`
  ).bind(user.id).first();
  if (!row) return c.json({ me: user.id, call: null });
  var payload = await alixCallPayload(c.env, row.id);
  if (payload && payload.status === "ringing" && Date.now() - payload.createdAt > ALIX_RING_TIMEOUT_MS) {
    await alixEndCall(c.env, payload.id, user.id, "timeout", c.executionCtx);
    return c.json({ me: user.id, call: null });
  }
  return c.json({ me: user.id, call: payload });
});

// TURN credentials for calls. STUN alone cannot connect two mobile networks
// behind symmetric NAT, which is why media needs a relay on cellular.
var alixIceCache = { at: 0, servers: null };
async function alixTurnIceServers(env3) {
  var keyId = env3.CALLS_TURN_KEY_ID;
  var keySecret = env3.CALLS_TURN_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  if (alixIceCache.servers && Date.now() - alixIceCache.at < 45 * 60 * 1e3) return alixIceCache.servers;
  var res = await fetch(
    "https://rtc.live.cloudflare.com/v1/turn/keys/" + encodeURIComponent(keyId) + "/credentials/generate-ice-servers",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + keySecret, "content-type": "application/json" },
      body: JSON.stringify({ ttl: 3600 })
    }
  );
  if (!res.ok) throw new AppError(502, API_ERROR_CODES.INTERNAL, "Could not prepare the call relay");
  var data = await res.json();
  if (!data || !Array.isArray(data.iceServers) || !data.iceServers.length) return null;
  alixIceCache = { at: Date.now(), servers: data.iceServers };
  return alixIceCache.servers;
}
__name(alixTurnIceServers, "alixTurnIceServers");
alixCallsRouter.get("/ice", async (c) => {
  var servers = await alixTurnIceServers(c.env).catch(function () { return null; });
  return c.json({ iceServers: servers || [] }, 200, { "Cache-Control": "private, no-store" });
});

// GET /api/calls/:id — call state, participants and published tracks.
// History is private to the signed-in participant. Clearing it does not
// delete the call or affect anyone else's history.
async function alixEnsureCallHistory(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS call_history_hidden (user_id TEXT NOT NULL, call_id TEXT NOT NULL, PRIMARY KEY (user_id, call_id))").run();
}
alixCallsRouter.get("/history", async (c) => {
  const user = currentUser(c), env = c.env;
  await alixEnsureCallHistory(env);
  const requested = Number(c.req.query("limit"));
  const limit = Number.isFinite(requested) && requested > 0 ? Math.min(60, Math.floor(requested)) : 40;
  const { results: rows } = await env.DB.prepare(
    `SELECT c.*, cp.status AS my_status, cp.joined_at AS my_joined_at
       FROM call_participants cp JOIN calls c ON c.id = cp.call_id
      WHERE cp.user_id = ?1 AND c.status != 'preparing'
        AND NOT EXISTS (SELECT 1 FROM call_history_hidden h WHERE h.user_id = ?1 AND h.call_id = c.id)
      ORDER BY c.created_at DESC, c.id DESC LIMIT ?2`
  ).bind(user.id, limit).all();
  if (!rows.length) return c.json({ items: [] }, 200, { "Cache-Control": "private, no-store" });
  const ids = rows.map((row) => row.id);
  const { results: peers } = await env.DB.prepare(
    `SELECT cp.call_id, cp.user_id, u.username, u.full_name, p.avatar_media_id
       FROM call_participants cp JOIN users u ON u.id = cp.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
      WHERE cp.call_id IN (${ids.map(() => "?").join(",")}) ORDER BY cp.user_id`
  ).bind(...ids).all();
  const byCall = new Map(ids.map((id) => [id, []]));
  for (const p of peers) byCall.get(p.call_id)?.push({ userId: p.user_id, user: {
    id: p.user_id, username: p.username, fullName: p.full_name,
    avatarUrl: p.avatar_media_id ? "/media/" + p.avatar_media_id + "?variant=avatar" : null,
  } });
  return c.json({ items: rows.map((row) => {
    const incoming = row.caller_id !== user.id;
    return {
      id: row.id, meId: user.id, conversationId: row.conversation_id, callType: row.call_type,
      isGroup: Boolean(row.is_group), status: row.status, createdAt: row.created_at,
      answeredAt: row.answered_at, endedAt: row.ended_at, durationSeconds: row.duration_seconds ?? 0,
      direction: incoming ? "incoming" : "outgoing",
      myStatus: incoming && row.my_status === "left" && row.my_joined_at == null ? "invited" : row.my_status,
      participants: byCall.get(row.id),
    };
  }) }, 200, { "Cache-Control": "private, no-store" });
});
alixCallsRouter.delete("/history/:id", async (c) => {
  const user = currentUser(c), env = c.env, id = c.req.param("id");
  await alixEnsureCallHistory(env);
  const changed = await env.DB.prepare(
    `INSERT OR IGNORE INTO call_history_hidden (user_id, call_id)
     SELECT cp.user_id, cp.call_id FROM call_participants cp JOIN calls c ON c.id = cp.call_id
      WHERE cp.user_id = ?1 AND cp.call_id = ?2 AND c.status = 'ended'`
  ).bind(user.id, id).run();
  if (!changed.meta.changes) {
    const hidden = await env.DB.prepare("SELECT 1 FROM call_history_hidden WHERE user_id = ?1 AND call_id = ?2").bind(user.id, id).first();
    if (!hidden) throw notFound("Finished call not found");
  }
  return c.json({ ok: true });
});
alixCallsRouter.delete("/history", async (c) => {
  const user = currentUser(c), env = c.env;
  await alixEnsureCallHistory(env);
  await env.DB.prepare(
    `INSERT OR IGNORE INTO call_history_hidden (user_id, call_id)
     SELECT cp.user_id, cp.call_id FROM call_participants cp JOIN calls c ON c.id = cp.call_id
      WHERE cp.user_id = ?1 AND c.status = 'ended'`
  ).bind(user.id).run();
  return c.json({ ok: true });
});

alixCallsRouter.get("/:id", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  if (!await alixCallMember(c.env, id, user.id)) throw notFound("Call not found");
  var payload = await alixCallPayload(c.env, id);
  if (!payload) throw notFound("Call not found");
  if (payload.status === "ringing" && Date.now() - payload.createdAt > ALIX_RING_TIMEOUT_MS) {
    await alixEndCall(c.env, id, user.id, "timeout", c.executionCtx);
    var ended = await alixCallPayload(c.env, id);
    return c.json({ call: ended });
  }
  return c.json({ call: payload });
});

// POST /api/calls/:id/answer
alixCallsRouter.post("/:id/answer", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  var me = await alixCallMember(c.env, id, user.id);
  if (!me) throw notFound("Call not found");
  var call = await c.env.DB.prepare("SELECT status, caller_id, created_at FROM calls WHERE id = ?1").bind(id).first();
  if (!call) throw notFound("Call not found");
  if (call.status === "ringing" && Date.now() - call.created_at > ALIX_RING_TIMEOUT_MS) {
    await alixEndCall(c.env, id, user.id, "timeout", c.executionCtx);
    throw badRequest("This call has expired");
  }
  if (call.status !== "ringing" && call.status !== "active") throw badRequest("This call is not ready to answer");
  var now = Date.now();
  const [joined] = await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE call_participants SET status = 'joined', joined_at = COALESCE(joined_at, ?1), left_at = NULL WHERE call_id = ?2 AND user_id = ?3 AND status IN ('invited','joined') AND EXISTS (SELECT 1 FROM calls WHERE id=?2 AND status IN ('ringing','active'))"
    ).bind(now, id, user.id),
    c.env.DB.prepare(
      "UPDATE calls SET status = 'active', answered_at = COALESCE(answered_at, ?1) WHERE id = ?2 AND status = 'ringing' AND EXISTS (SELECT 1 FROM call_participants WHERE call_id=?2 AND user_id=?3 AND status='joined')"
    ).bind(now, id, user.id)
  ]);
  if (!joined.meta.changes) throw badRequest("This call is no longer available");
  var payload = await alixCallPayload(c.env, id);
  var others = await alixCallParticipantIds(c.env, id);
  await alixEmitCall(c.env, others, {
    type: "call",
    event: "accepted",
    callId: id,
    call: payload
  });
  return c.json({ call: payload });
});

// POST /api/calls/:id/decline
alixCallsRouter.post("/:id/decline", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  var me = await alixCallMember(c.env, id, user.id);
  if (!me) throw notFound("Call not found");
  var now = Date.now();
  await c.env.DB.prepare(
    "UPDATE call_participants SET status = 'declined', left_at = ?1 WHERE call_id = ?2 AND user_id = ?3 AND status = 'invited'"
  ).bind(now, id, user.id).run();
  var remaining = await c.env.DB.prepare(
    "SELECT COUNT(*) AS n FROM call_participants WHERE call_id = ?1 AND status = 'invited'"
  ).bind(id).first();
  var ids = await alixCallParticipantIds(c.env, id);
  await alixEmitCall(c.env, ids.filter((pid) => pid !== user.id), {
    type: "call",
    event: "declined",
    callId: id,
    userId: user.id
  });
  if (!remaining || remaining.n === 0) {
    var still = await c.env.DB.prepare(
      "SELECT COUNT(*) AS n FROM call_participants WHERE call_id = ?1 AND status = 'joined'"
    ).bind(id).first();
    if (!still || still.n <= 1) await alixEndCall(c.env, id, user.id, "declined", c.executionCtx);
  }
  return c.json({ ok: true });
});

// POST /api/calls/:id/end — caller hangs up.
alixCallsRouter.post("/:id/end", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  if (!await alixCallMember(c.env, id, user.id)) throw notFound("Call not found");
  await alixEndCall(c.env, id, user.id, "ended", c.executionCtx);
  return c.json({ ok: true });
});

// POST /api/calls/:id/leave — a callee hangs up.
alixCallsRouter.post("/:id/leave", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  if (!await alixCallMember(c.env, id, user.id)) throw notFound("Call not found");
  var now = Date.now();
  await c.env.DB.prepare(
    "UPDATE call_participants SET status = 'left', left_at = ?1 WHERE call_id = ?2 AND user_id = ?3"
  ).bind(now, id, user.id).run();
  await c.env.DB.prepare("DELETE FROM call_tracks WHERE call_id = ?1 AND user_id = ?2").bind(id, user.id).run();
  var ids = await alixCallParticipantIds(c.env, id);
  await alixEmitCall(c.env, ids.filter((pid) => pid !== user.id), { type: "call", event: "left", callId: id });
  var joined = await c.env.DB.prepare(
    "SELECT COUNT(*) AS n FROM call_participants WHERE call_id = ?1 AND status = 'joined'"
  ).bind(id).first();
  if (!joined || joined.n === 0) await alixEndCall(c.env, id, user.id, "left", c.executionCtx);
  return c.json({ ok: true });
});

// POST /api/calls/:id/invite — add more people to a live call.
alixCallsRouter.post("/:id/invite", rateLimit({ bucket: "call-invite", limit: 12, windowMs: 60 * 1e3 }), async (c) => {
  const user = currentUser(c);
  const id = c.req.param("id");
  const member = await alixCallMember(c.env, id, user.id);
  if (!member || member.status !== "joined") throw notFound("Call not found");
  const call = await c.env.DB.prepare(
    "SELECT conversation_id, status, call_type FROM calls WHERE id = ?1"
  ).bind(id).first();
  if (!call || !["ringing", "active"].includes(call.status)) throw badRequest("This call is not accepting invitations");
  if (!call.conversation_id) throw badRequest("This call has no conversation to invite from");
  const body = await c.req.json().catch(() => ({}));
  const wanted = Array.isArray(body?.participantIds)
    ? [...new Set(body.participantIds.filter((pid) => typeof pid === "string" && pid && pid !== user.id))]
    : [];
  if (!wanted.length || wanted.length > 8) throw badRequest("Choose between one and eight people");
  // Handle duplicate/concurrent invitations in the DB. Only rows inserted by
  // this request can ring, and outsiders must still pass account/block checks.
  const inserted = await c.env.DB.batch(wanted.map((pid) => c.env.DB.prepare(
    `INSERT INTO call_participants (call_id, user_id, status)
     SELECT c.id, u.id, 'invited' FROM calls c JOIN users u ON u.id = ?2 AND u.status = 'active'
      WHERE c.id = ?1 AND c.status IN ('ringing', 'active')
        AND EXISTS (SELECT 1 FROM call_participants cp WHERE cp.call_id = c.id AND cp.user_id = ?3 AND cp.status = 'joined')
        AND NOT EXISTS (SELECT 1 FROM blocks b JOIN call_participants p ON p.call_id = c.id AND p.status IN ('joined','invited')
          WHERE (b.blocker_id = p.user_id AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = p.user_id))
      ON CONFLICT(call_id, user_id) DO NOTHING RETURNING user_id`
  ).bind(id, pid, user.id)));
  const invitees = inserted.flatMap((row) => row.results.map((part) => part.user_id));
  if (invitees.length) await c.env.DB.prepare("UPDATE calls SET is_group = 1 WHERE id = ?1").bind(id).run();
  const payload = await alixCallPayload(c.env, id);
  if (!payload || !["ringing", "active"].includes(payload.status)) throw badRequest("This call has ended");
  if (!invitees.length) return c.json({ call: payload, invited: 0, invitedIds: [] });

  c.executionCtx.waitUntil(sendWebPush(c.env, invitees, {
    kind: "incoming_call", id, video: call.call_type === "video"
  }, call.conversation_id, { allowInvitedGuests: true }));
  const existing = payload.participants.filter((part) => !invitees.includes(part.userId)).map((part) => part.userId);
  await Promise.all([
    alixEmitCall(c.env, invitees, { type: "call", event: "incoming", invite: true, callId: id, call: payload }),
    alixEmitCall(c.env, existing, { type: "call", event: "participants", callId: id, call: payload })
  ]);
  return c.json({ call: payload, invited: invitees.length, invitedIds: invitees });
});

// The SFU credentials belong to the worker, so every destination session
// must belong to this authenticated participant and this call.
async function callMediaParticipant(env, callId, userId) {
  var member = await env.DB.prepare(
    "SELECT cp.status AS participant_status, c.status AS call_status, c.caller_id FROM call_participants cp JOIN calls c ON c.id = cp.call_id WHERE cp.call_id = ?1 AND cp.user_id = ?2"
  ).bind(callId, userId).first();
  if (!member || !["invited", "joined"].includes(member.participant_status) ||
      !["preparing", "ringing", "active"].includes(member.call_status) ||
      (member.call_status === "preparing" && member.caller_id !== userId)) throw notFound("Call not found");
  return member;
}

async function requireOwnedMediaSession(env, callId, userId, sessionId) {
  var owned = await env.DB.prepare(
    "SELECT 1 AS owned FROM call_media_sessions WHERE session_id = ?1 AND call_id = ?2 AND user_id = ?3"
  ).bind(sessionId, callId, userId).first();
  if (!owned) throw notFound("Media session not found");
}

// POST /api/calls/:id/session — mint one SFU session (publish or subscribe).
alixCallsRouter.post("/:id/session", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  await callMediaParticipant(c.env, id, user.id);
  var created = await alixSfuRequest(c.env, "/sessions/new", "POST", null);
  if (!created.sessionId) throw new AppError(502, API_ERROR_CODES.INTERNAL, "Call service did not return a session");
  await c.env.DB.prepare(
    "INSERT INTO call_media_sessions (session_id, call_id, user_id) VALUES (?1, ?2, ?3)"
  ).bind(created.sessionId, id, user.id).run();
  return c.json({ sessionId: created.sessionId });
});

// POST /api/calls/:id/publish — send local mic/camera tracks to the SFU.
alixCallsRouter.post("/:id/publish", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  var member = await callMediaParticipant(c.env, id, user.id);
  if (member.participant_status !== "joined" || (member.call_status !== "active" && member.caller_id !== user.id)) throw forbidden("Answer the call before publishing media");
  var body = await c.req.json().catch(() => ({}));
  var sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  var description = body.sessionDescription;
  var wanted = Array.isArray(body.tracks) ? body.tracks : [];
  if (!sessionId || !description || typeof description.sdp !== "string" || !wanted.length) {
    throw badRequest("sessionId, sessionDescription and tracks are required");
  }
  await requireOwnedMediaSession(c.env, id, user.id, sessionId);
  var sentByMid = {};
  var sfuTracks = [];
  wanted.forEach((track, index) => {
    var mid = track && track.mid != null ? String(track.mid) : "";
    if (!mid) return;
    var kind = track.kind === "audio" ? "audio" : "video";
    var trackName = "alix-" + user.id.slice(-6) + "-" + kind + "-" + (index + 1);
    sentByMid[mid] = { kind, trackName };
    sfuTracks.push({ location: "local", mid, trackName });
  });
  if (!sfuTracks.length) throw badRequest("No publishable tracks");
  var result = await alixSfuRequest(c.env, "/sessions/" + encodeURIComponent(sessionId) + "/tracks/new", "POST", {
    sessionDescription: description,
    tracks: sfuTracks
  });
  var now = Date.now();
  var statements = [];
  (result.tracks || []).forEach((track) => {
    if (!track || track.errorCode || track.errorDescription) return;
    var sent = sentByMid[String(track.mid)];
    if (!sent) return;
    var trackName = track.trackName || sent.trackName;
    if (!trackName) return;
    var kind = sent.kind;
    statements.push(
      c.env.DB.prepare(
        `INSERT INTO call_tracks (call_id, user_id, kind, track_name, session_id, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT(call_id, user_id, kind) DO UPDATE SET
           track_name = excluded.track_name, session_id = excluded.session_id, created_at = excluded.created_at`
      ).bind(id, user.id, kind, trackName, sessionId, now)
    );
  });
  if (statements.length) {
    await c.env.DB.batch(statements);
    var ids = await alixCallParticipantIds(c.env, id);
    await alixEmitCall(c.env, ids.filter((pid) => pid !== user.id), { type: "call", event: "tracks", callId: id });
  }
  return c.json(result);
});

// POST /api/calls/:id/subscribe — pull the peer's tracks from the SFU.
alixCallsRouter.post("/:id/subscribe", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  var member = await callMediaParticipant(c.env, id, user.id);
  var body = await c.req.json().catch(() => ({}));
  var sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  var wanted = Array.isArray(body.tracks) ? body.tracks : [];
  if (!sessionId || !wanted.length) throw badRequest("sessionId and tracks are required");
  await requireOwnedMediaSession(c.env, id, user.id, sessionId);
  if (member.participant_status === "invited" && member.call_status !== "ringing") throw forbidden("Answer the call before receiving media");
  var known = await c.env.DB.prepare(
    "SELECT user_id, track_name, session_id FROM call_tracks WHERE call_id = ?1"
  ).bind(id).all();
  var byKey = new Map((known.results || []).map((t) => [t.track_name + "|" + t.session_id, t]));
  var sfuTracks = [];
  wanted.forEach((track) => {
    if (!track || typeof track.trackName !== "string" || typeof track.sessionId !== "string") return;
    var source = byKey.get(track.trackName + "|" + track.sessionId);
    if (!source || (member.participant_status === "invited" && source.user_id !== member.caller_id)) return;
    if (track.sessionId === sessionId) return;
    sfuTracks.push({ location: "remote", sessionId: track.sessionId, trackName: track.trackName });
  });
  if (!sfuTracks.length) throw notFound("Those tracks are not available");
  var result = await alixSfuRequest(c.env, "/sessions/" + encodeURIComponent(sessionId) + "/tracks/new", "POST", {
    tracks: sfuTracks
  });
  return c.json(result);
});

// PUT /api/calls/:id/renegotiate — complete the subscriber handshake.
alixCallsRouter.put("/:id/renegotiate", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");
  await callMediaParticipant(c.env, id, user.id);
  var body = await c.req.json().catch(() => ({}));
  var sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  if (!sessionId || !body.sessionDescription) throw badRequest("sessionId and sessionDescription are required");
  await requireOwnedMediaSession(c.env, id, user.id, sessionId);
  var result = await alixSfuRequest(
    c.env,
    "/sessions/" + encodeURIComponent(sessionId) + "/renegotiate",
    "PUT",
    { sessionDescription: body.sessionDescription }
  );
  return c.json(result);
});

// PUT /api/calls/:id/close — drop local tracks on hangup.
alixCallsRouter.put("/:id/close", async (c) => {
  var user = currentUser(c);
  var id = c.req.param("id");

  var body = await c.req.json().catch(() => ({}));
  var sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  var tracks = Array.isArray(body.tracks) ? body.tracks.filter((t) => t && t.mid != null) : [];
  if (!sessionId) throw badRequest("sessionId is required");
  await requireOwnedMediaSession(c.env, id, user.id, sessionId);
  var result = {};
  if (tracks.length) {
    result = await alixSfuRequest(
      c.env,
      "/sessions/" + encodeURIComponent(sessionId) + "/tracks/close",
      "PUT",
      { tracks: tracks.map((t) => ({ mid: String(t.mid) })) }
    );
  }
  await c.env.DB.prepare(
    "DELETE FROM call_tracks WHERE call_id = ?1 AND user_id = ?2 AND session_id = ?3"
  ).bind(id, user.id, sessionId).run();
  var ids = await alixCallParticipantIds(c.env, id);
  await alixEmitCall(c.env, ids.filter((pid) => pid !== user.id), { type: "call", event: "tracks", callId: id });
  return c.json(result);
});

app.route("/api/calls", alixCallsRouter);

// Community routes restored from ALIX release 53214581.
var postCollaborators = sqliteTable(
  "post_collaborators",
  {
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["pending", "accepted", "declined"] }).notNull().default("pending"),
    invitedBy: text("invited_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: now("created_at").notNull(),
    respondedAt: now("responded_at")
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("post_collaborators_user_idx").on(t.userId, t.status, t.createdAt)
  ]
);
var profileCustomizations = sqliteTable("profile_customizations", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  accent: text("accent").notNull().default(""),
  theme: text("theme").notNull().default("default"),
  layout: text("layout").notNull().default("grid"),
  favouriteSong: text("favourite_song").notNull().default(""),
  links: text("links").notNull().default("[]"),
  badges: text("badges").notNull().default("[]"),
  updatedAt: now("updated_at").notNull()
});
var profileFeaturedPosts = sqliteTable(
  "profile_featured_posts",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    createdAt: now("created_at").notNull()
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.postId] }),
    index("profile_featured_user_idx").on(t.userId, t.position)
  ]
);
var userNotes = sqliteTable(
  "user_notes",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    musicTitle: text("music_title"),
    audience: text("audience", { enum: ["everyone", "followers", "close_friends"] }).notNull().default("followers"),
    createdAt: now("created_at").notNull(),
    expiresAt: now("expires_at").notNull(),
    deletedAt: now("deleted_at")
  },
  (t) => [
    index("user_notes_user_idx").on(t.userId, t.createdAt),
    index("user_notes_expiry_idx").on(t.expiresAt)
  ]
);
var savedCollections = sqliteTable(
  "saved_collections",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    coverMediaId: text("cover_media_id").references(() => media.id, { onDelete: "set null" }),
    createdAt: now("created_at").notNull(),
    updatedAt: now("updated_at").notNull()
  },
  (t) => [uniqueIndex("saved_collections_name_uq").on(t.userId, t.name)]
);
var savedCollectionPosts = sqliteTable(
  "saved_collection_posts",
  {
    collectionId: text("collection_id").notNull().references(() => savedCollections.id, { onDelete: "cascade" }),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    createdAt: now("created_at").notNull()
  },
  (t) => [
    primaryKey({ columns: [t.collectionId, t.postId] }),
    index("saved_collection_posts_post_idx").on(t.postId)
  ]
);
var questions = sqliteTable(
  "questions",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    prompt: text("prompt").notNull(),
    allowAnonymous: integer("allow_anonymous", { mode: "boolean" }).notNull().default(true),
    isOpen: integer("is_open", { mode: "boolean" }).notNull().default(true),
    createdAt: now("created_at").notNull(),
    expiresAt: now("expires_at"),
    deletedAt: now("deleted_at")
  },
  (t) => [index("questions_user_idx").on(t.userId, t.createdAt)]
);
var questionResponses = sqliteTable(
  "question_responses",
  {
    id: id(),
    questionId: text("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    isAnonymous: integer("is_anonymous", { mode: "boolean" }).notNull().default(false),
    isShared: integer("is_shared", { mode: "boolean" }).notNull().default(false),
    createdAt: now("created_at").notNull(),
    deletedAt: now("deleted_at")
  },
  (t) => [index("question_responses_question_idx").on(t.questionId, t.createdAt)]
);
var memoriesPreferences = sqliteTable("memories_preferences", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  hiddenDates: text("hidden_dates").notNull().default("[]"),
  updatedAt: now("updated_at").notNull()
});
var wrappedShares = sqliteTable(
  "wrapped_shares",
  {
    token: text("token").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    createdAt: now("created_at").notNull()
  },
  (t) => [uniqueIndex("wrapped_shares_user_year_uq").on(t.userId, t.year)]
);
var profileVisits = sqliteTable(
  "profile_visits",
  {
    id: id(),
    profileUserId: text("profile_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    visitedAt: now("visited_at").notNull()
  },
  (t) => [
    index("profile_visits_profile_idx").on(t.profileUserId, t.visitedAt),
    index("profile_visits_lookup_idx").on(t.profileUserId, t.visitorId, t.visitedAt)
  ]
);
var profileVisitorSettings = sqliteTable("profile_visitor_settings", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
  updatedAt: now("updated_at").notNull()
});
var collectionsRouter = new Hono3();
var writeLimit6 = rateLimit({ bucket: "write", limit: 60, windowMs: 60 * 1e3 });
collectionsRouter.use("*", requireAuth);
async function ownCollection(c, id2, userId) {
  const rows = await db(c).select().from(savedCollections).where(and(eq(savedCollections.id, id2), eq(savedCollections.userId, userId))).limit(1);
  if (!rows[0]) throw notFound("Collection not found");
  return rows[0];
}
__name(ownCollection, "ownCollection");
collectionsRouter.get("/", async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select({
    id: savedCollections.id,
    name: savedCollections.name,
    createdAt: savedCollections.createdAt,
    coverMediaId: savedCollections.coverMediaId,
    count: sql`(select count(*) from saved_collection_posts p where p.collection_id = ${savedCollections.id})`
  }).from(savedCollections).where(eq(savedCollections.userId, user.id)).orderBy(desc(savedCollections.createdAt));
  const all = await db(c).select({
    n: sql`count(*)`,
    cover: sql`(
        select m.id from saved_posts s
        join post_media pm on pm.post_id = s.post_id
        join media m on m.id = pm.media_id
        where s.user_id = ${user.id}
        order by s.created_at desc, pm.position asc
        limit 1
      )`
  }).from(savedPosts).where(eq(savedPosts.userId, user.id));
  return c.json({
    allSaved: {
      count: Number(all[0]?.n ?? 0),
      coverUrl: all[0]?.cover ? thumbUrl(all[0].cover) : null
    },
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      count: Number(row.count),
      coverUrl: row.coverMediaId ? "/api/collections/" + row.id + "/cover" : null,
      createdAt: new Date(row.createdAt).toISOString()
    }))
  });
});
collectionsRouter.post("/", writeLimit6, async (c) => {
  const user = currentUser(c);
  const body = await jsonBody(c);
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  if (!name) throw badRequest("Name your collection");
  const existing = await db(c).select({ id: savedCollections.id }).from(savedCollections).where(and(eq(savedCollections.userId, user.id), sql`lower(${savedCollections.name}) = ${name.toLowerCase()}`)).limit(1);
  if (existing[0]) throw conflict("You already have a collection with that name");
  const coverMediaId = typeof body.coverMediaId === "string" ? body.coverMediaId : null;
  if (coverMediaId) {
    const rows = await db(c).select({ id: media.id }).from(media).where(and(eq(media.id, coverMediaId), eq(media.ownerId, user.id))).limit(1);
    if (!rows[0]) throw badRequest("Cover must be an image you uploaded");
  }
  const id2 = nextId();
  const now2 = Date.now();
  await db(c).insert(savedCollections).values({ id: id2, userId: user.id, name, coverMediaId, createdAt: now2, updatedAt: now2 });
  return c.json({ collection: { id: id2, name, count: 0, coverUrl: coverMediaId ? "/api/collections/" + id2 + "/cover" : null } }, 201);
});
collectionsRouter.patch("/:id", writeLimit6, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await ownCollection(c, id2, user.id);
  const body = await jsonBody(c);
  const patch = { updatedAt: Date.now() };
  if (body.name !== void 0) {
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
    if (!name) throw badRequest("Name cannot be empty");
    patch.name = name;
  }
  if (body.coverMediaId !== void 0) {
    patch.coverMediaId = typeof body.coverMediaId === "string" && body.coverMediaId ? body.coverMediaId : null;
  }
  await db(c).update(savedCollections).set(patch).where(eq(savedCollections.id, id2));
  const row = await ownCollection(c, id2, user.id);
  return c.json({
    collection: {
      id: row.id,
      name: row.name,
      coverUrl: row.coverMediaId ? "/api/collections/" + row.id + "/cover" : null
    }
  });
});
collectionsRouter.delete("/:id", writeLimit6, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await ownCollection(c, id2, user.id);
  await db(c).delete(savedCollections).where(eq(savedCollections.id, id2));
  return c.json({ ok: true });
});
collectionsRouter.get("/:id", async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const collection = await ownCollection(c, id2, user.id);
  const limit = clampLimit(Number(c.req.query("limit") ?? 12));
  const rows = await db(c).select({ postId: savedCollectionPosts.postId }).from(savedCollectionPosts).where(eq(savedCollectionPosts.collectionId, id2)).orderBy(desc(savedCollectionPosts.createdAt)).limit(limit);
  const items = [];
  for (const row of rows) {
    if (!await canViewOwnerContent(c, user.id, user.id)) continue;
    const post2 = await getPost(c, row.postId, user.id);
    if (post2) items.push(post2);
  }
  return c.json({
    collection: { id: collection.id, name: collection.name, coverUrl: collection.coverMediaId ? "/api/collections/" + collection.id + "/cover" : null },
    items,
    nextCursor: null
  });
});
collectionsRouter.get("/:id/cover", async (c) => {
  const user = currentUser(c);
  const collection = await ownCollection(c, c.req.param("id"), user.id);
  const [image] = await db(c).select({ key: media.r2Key, type: media.mimeType }).from(media)
    .where(and(eq(media.id, collection.coverMediaId), eq(media.ownerId, user.id), eq(media.status, "ready"), eq(media.kind, "image"))).limit(1);
  if (!image || !/^image\/(jpeg|png|webp|gif|avif)$/.test(image.type)) throw notFound("Cover not found");
  const object = await c.env.MEDIA.get(image.key);
  if (!object) throw notFound("Cover not found");
  return new Response(object.body, { headers: {
    "content-type": image.type, "cache-control": "private, no-store",
    "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox",
  } });
});
collectionsRouter.post("/:id/posts", writeLimit6, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  await ownCollection(c, id2, user.id);
  const body = await jsonBody(c);
  const postId = typeof body.postId === "string" ? body.postId : "";
  if (!postId) throw badRequest("Which post?");
  await assertPostVisible(c, postId, user.id);
  const rows = await db(c).select({ userId: posts.userId, deletedAt: posts.deletedAt }).from(posts).where(and(eq(posts.id, postId), publishedContent(posts))).limit(1);
  if (!rows[0]) throw notFound("Post not found");
  if (!await canViewOwnerContent(c, user.id, rows[0].userId)) throw notFound("Post not found");
  const now2 = Date.now();
  await db(c).batch([
    db(c).insert(savedCollectionPosts).values({ collectionId: id2, postId, createdAt: now2 }).onConflictDoNothing(),
    // Saving into a collection also keeps the post in All Saved.
    db(c).insert(savedPosts).values({ postId, userId: user.id, createdAt: now2 }).onConflictDoNothing(),
    db(c).update(savedCollections).set({ updatedAt: now2 }).where(eq(savedCollections.id, id2))
  ]);
  return c.json({ saved: true, collectionId: id2, postId }, 201);
});
collectionsRouter.delete("/:id/posts/:postId", writeLimit6, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const postId = c.req.param("postId");
  await ownCollection(c, id2, user.id);
  await db(c).delete(savedCollectionPosts).where(and(eq(savedCollectionPosts.collectionId, id2), eq(savedCollectionPosts.postId, postId)));
  const remaining = await db(c).select({ n: sql`count(*)` }).from(savedCollectionPosts).innerJoin(savedCollections, eq(savedCollections.id, savedCollectionPosts.collectionId)).where(and(eq(savedCollectionPosts.postId, postId), eq(savedCollections.userId, user.id)));
  if (Number(remaining[0]?.n ?? 0) === 0) {
    await db(c).delete(savedPosts).where(and(eq(savedPosts.postId, postId), eq(savedPosts.userId, user.id)));
  }
  return c.json({ removed: true });
});
collectionsRouter.post("/:id/move", writeLimit6, async (c) => {
  const user = currentUser(c);
  const fromId = c.req.param("id");
  await ownCollection(c, fromId, user.id);
  const body = await jsonBody(c);
  const postId = typeof body.postId === "string" ? body.postId : "";
  const toId = typeof body.toCollectionId === "string" ? body.toCollectionId : "";
  if (!postId || !toId) throw badRequest("Pick a post and a destination");
  if (toId === fromId) throw badRequest("That is the same collection");
  await ownCollection(c, toId, user.id);
  const now2 = Date.now();
  await db(c).batch([
    db(c).delete(savedCollectionPosts).where(and(eq(savedCollectionPosts.collectionId, fromId), eq(savedCollectionPosts.postId, postId))),
    db(c).insert(savedCollectionPosts).values({ collectionId: toId, postId, createdAt: now2 }).onConflictDoNothing()
  ]);
  return c.json({ moved: true });
});
collectionsRouter.get("/me/cover-options", async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select({ id: media.id, thumbKey: media.thumbKey }).from(media).where(and(eq(media.ownerId, user.id), eq(media.kind, "image"), eq(media.status, "ready"))).orderBy(desc(media.createdAt)).limit(24);
  return c.json({ items: rows.map((row) => ({ id: row.id, thumbUrl: thumbUrl(row.id) })) });
});
collectionsRouter.post("/:id/from-post/:postId", writeLimit6, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const postId = c.req.param("postId");
  await ownCollection(c, id2, user.id);
  const exists2 = await db(c).select({ postId: savedCollectionPosts.postId }).from(savedCollectionPosts).where(and(eq(savedCollectionPosts.collectionId, id2), eq(savedCollectionPosts.postId, postId))).limit(1);
  if (!exists2[0]) {
    const now2 = Date.now();
    await db(c).batch([
      db(c).insert(savedCollectionPosts).values({ collectionId: id2, postId, createdAt: now2 }),
      db(c).insert(savedPosts).values({ postId, userId: user.id, createdAt: now2 }).onConflictDoNothing(),
      db(c).update(savedCollections).set({ updatedAt: now2 }).where(eq(savedCollections.id, id2))
    ]);
  }
  return c.json({ saved: true });
});
var notesRouter = new Hono3();
var writeLimit7 = rateLimit({ bucket: "write", limit: 60, windowMs: 60 * 1e3 });
var NOTE_TTL_MS = 24 * 60 * 60 * 1e3;
var AUDIENCES = /* @__PURE__ */ new Set(["everyone", "followers", "close_friends"]);
notesRouter.use("*", requireAuth);
async function directConversation(c, userId, otherId) {
  const mine = await db(c).select({ conversationId: conversationParticipants.conversationId }).from(conversationParticipants).innerJoin(conversations, eq(conversations.id, conversationParticipants.conversationId)).where(and(eq(conversationParticipants.userId, userId), eq(conversations.isGroup, false)));
  if (mine.length > 0) {
    const ids = mine.map((row) => row.conversationId);
    const parts = await db(c).select({ conversationId: conversationParticipants.conversationId, userId: conversationParticipants.userId }).from(conversationParticipants).where(inArray(conversationParticipants.conversationId, ids));
    const byConversation = /* @__PURE__ */ new Map();
    for (const part of parts) {
      const list = byConversation.get(part.conversationId) ?? [];
      list.push(part.userId);
      byConversation.set(part.conversationId, list);
    }
    for (const [conversationId, members] of byConversation) {
      if (members.length === 2 && members.includes(userId) && members.includes(otherId)) return conversationId;
    }
  }
  const id2 = nextId();
  const now2 = Date.now();
  await db(c).insert(conversations).values({ id: id2, isGroup: false, createdBy: userId, createdAt: now2, lastMessageAt: now2 });
  await db(c).insert(conversationParticipants).values([
    { conversationId: id2, userId, joinedAt: now2, lastReadAt: now2, unreadCount: 0 },
    { conversationId: id2, userId: otherId, joinedAt: now2, lastReadAt: null, unreadCount: 0 }
  ]);
  return id2;
}
__name(directConversation, "directConversation");
notesRouter.get("/", async (c) => {
  const user = currentUser(c);
  const now2 = Date.now();
  const following = await db(c).select({ followingId: follows.followingId }).from(follows).where(eq(follows.followerId, user.id));
  const authorIds = [...following.map((row) => row.followingId), user.id];
  const rows = await db(c).select({
    id: userNotes.id,
    body: userNotes.body,
    musicTitle: userNotes.musicTitle,
    audience: userNotes.audience,
    createdAt: userNotes.createdAt,
    expiresAt: userNotes.expiresAt,
    authorId: userNotes.userId,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(userNotes).innerJoin(users, eq(users.id, userNotes.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(
    and(
      inArray(userNotes.userId, authorIds),
      isNull(userNotes.deletedAt),
      gt(userNotes.expiresAt, now2),
      // "close friends" is delivered to mutuals: the author must follow the viewer back.
      or(
        eq(userNotes.userId, user.id),
        ne(userNotes.audience, "close_friends"),
        sql`exists (select 1 from follows f where f.follower_id = ${userNotes.userId} and f.following_id = ${user.id})`
      )
    )
  ).orderBy(desc(userNotes.createdAt)).limit(60);
  const seen = /* @__PURE__ */ new Set();
  const items = [];
  for (const row of rows) {
    if (seen.has(row.authorId) || !await canViewOwnerContent(c, user.id, row.authorId)) continue;
    seen.add(row.authorId);
    items.push({
      id: row.id,
      body: row.body,
      musicTitle: row.musicTitle,
      audience: row.audience,
      author: authorFrom(row),
      isMine: row.authorId === user.id,
      createdAt: new Date(row.createdAt).toISOString(),
      expiresAt: new Date(row.expiresAt).toISOString()
    });
  }
  return c.json({ items });
});
notesRouter.post("/", writeLimit7, async (c) => {
  const user = currentUser(c);
  const body = await jsonBody(c);
  const text3 = typeof body.body === "string" ? body.body.trim() : "";
  if (!text3) throw badRequest("Write something first");
  if (text3.length > 60) throw badRequest("Notes are limited to 60 characters");
  const audience = typeof body.audience === "string" && AUDIENCES.has(body.audience) ? body.audience : "followers";
  const musicTitle = typeof body.musicTitle === "string" ? body.musicTitle.trim().slice(0, 80) : "";
  const now2 = Date.now();
  const id2 = nextId();
  await db(c).batch([
    db(c).update(userNotes).set({ deletedAt: now2 }).where(and(eq(userNotes.userId, user.id), isNull(userNotes.deletedAt))),
    db(c).insert(userNotes).values({
      id: id2,
      userId: user.id,
      body: text3,
      musicTitle: musicTitle || null,
      audience,
      createdAt: now2,
      expiresAt: now2 + NOTE_TTL_MS
    })
  ]);
  const rows = await db(c).select({
    id: userNotes.id,
    body: userNotes.body,
    musicTitle: userNotes.musicTitle,
    audience: userNotes.audience,
    createdAt: userNotes.createdAt,
    expiresAt: userNotes.expiresAt,
    authorId: userNotes.userId,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(userNotes).innerJoin(users, eq(users.id, userNotes.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(eq(userNotes.id, id2)).limit(1);
  const row = rows[0];
  return c.json(
    {
      note: {
        id: row.id,
        body: row.body,
        musicTitle: row.musicTitle,
        audience: row.audience,
        author: authorFrom(row),
        isMine: true,
        createdAt: new Date(row.createdAt).toISOString(),
        expiresAt: new Date(row.expiresAt).toISOString()
      }
    },
    201
  );
});
notesRouter.delete("/:id", writeLimit7, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select({ userId: userNotes.userId, deletedAt: userNotes.deletedAt }).from(userNotes).where(eq(userNotes.id, id2)).limit(1);
  const row = rows[0];
  if (!row || row.deletedAt) throw notFound("Note not found");
  if (row.userId !== user.id) throw forbidden("That note is not yours");
  await db(c).update(userNotes).set({ deletedAt: Date.now() }).where(eq(userNotes.id, id2));
  return c.json({ ok: true });
});
notesRouter.post("/:id/reply", writeLimit7, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const body = await jsonBody(c);
  const text3 = typeof body.body === "string" ? body.body.trim() : "";
  if (!text3) throw badRequest("Write a reply first");
  const rows = await db(c).select({
    authorId: userNotes.userId,
    body: userNotes.body,
    audience: userNotes.audience,
    expiresAt: userNotes.expiresAt,
    deletedAt: userNotes.deletedAt
  }).from(userNotes).where(eq(userNotes.id, id2)).limit(1);
  const note = rows[0];
  if (!note || note.deletedAt || note.expiresAt < Date.now()) throw notFound("Note not found");
  if (note.authorId === user.id) throw badRequest("You cannot reply to your own note");
  if (!await canViewOwnerContent(c, user.id, note.authorId) ||
      !await isFollowing(c, user.id, note.authorId) ||
      (note.audience === "close_friends" && !await isFollowing(c, note.authorId, user.id))) {
    throw notFound("Note not found");
  }
  const conversationId = await directConversation(c, user.id, note.authorId);
  const now2 = Date.now();
  const messageId = nextId();
  const database = c.env.DB;
  const [insert] = await database.batch([
    database.prepare(`INSERT INTO messages (id, conversation_id, sender_id, body, created_at)
      SELECT ?, ?, ?, ?, ? WHERE ${directMessageGate}`).bind(messageId, conversationId, user.id, text3.slice(0, 1e3), now2, conversationId, user.id, user.id, user.id),
    database.prepare("UPDATE conversations SET last_message_at=MAX(COALESCE(last_message_at,0), ?) WHERE id=? AND EXISTS (SELECT 1 FROM messages WHERE id=?)").bind(now2, conversationId, messageId),
    database.prepare("UPDATE conversation_participants SET unread_count=unread_count+1 WHERE conversation_id=? AND user_id=? AND EXISTS (SELECT 1 FROM messages WHERE id=?)").bind(conversationId, note.authorId, messageId)
  ]);
  if (!insert.meta.changes) throw notFound("Note not found");
  const sender = { id: user.id, username: user.username, fullName: user.fullName, avatarMediaId: user.avatarMediaId };
  const message = { id: messageId, body: text3.slice(0, 1e3), senderId: user.id, storyId: null, createdAt: new Date(now2).toISOString() };
  await alixPublish(c.env, [user.id, note.authorId], { type: "message", conversationId, message, sender });
  await notify(c, {
    userId: note.authorId,
    actorId: user.id,
    type: "note_reply",
    entityType: "user",
    entityId: user.id,
    preview: text3.slice(0, 120),
    dedupeKey: `note_reply:${id2}:${user.id}:${now2}`
  });
  return c.json({ conversationId, messageId }, 201);
});
var questionsRouter = new Hono3();
var writeLimit8 = rateLimit({ bucket: "write", limit: 60, windowMs: 60 * 1e3 });
function questionShape(row) {
  return {
    id: row.id,
    prompt: row.prompt,
    allowAnonymous: row.allowAnonymous,
    isOpen: row.isOpen && !(row.expiresAt && row.expiresAt < Date.now()),
    author: authorFrom(row),
    responseCount: Number(row.responseCount ?? 0),
    createdAt: new Date(row.createdAt).toISOString(),
    expiresAt: row.expiresAt ? new Date(row.expiresAt).toISOString() : null
  };
}
__name(questionShape, "questionShape");
var questionColumns = {
  id: questions.id,
  prompt: questions.prompt,
  allowAnonymous: questions.allowAnonymous,
  isOpen: questions.isOpen,
  createdAt: questions.createdAt,
  expiresAt: questions.expiresAt,
  userId: questions.userId,
  username: users.username,
  fullName: users.fullName,
  avatarMediaId: userProfiles.avatarMediaId,
  isVerified: users.isVerified,
  verificationColor: users.verificationColor,
  responseCount: sql`(select count(*) from question_responses r where r.question_id = ${questions.id} and r.deleted_at is null)`
};
questionsRouter.get("/me", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select(questionColumns).from(questions).innerJoin(users, eq(users.id, questions.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(eq(questions.userId, user.id), isNull(questions.deletedAt))).orderBy(desc(questions.createdAt)).limit(30);
  const unseen = await db(c).select({ n: sql`count(*)` }).from(questionResponses).innerJoin(questions, eq(questions.id, questionResponses.questionId)).where(
    and(
      eq(questions.userId, user.id),
      isNull(questionResponses.deletedAt),
      gt(questionResponses.createdAt, Date.now() - 7 * 24 * 60 * 60 * 1e3)
    )
  );
  return c.json({ items: rows.map(questionShape), recentAnswers: Number(unseen[0]?.n ?? 0) });
});
questionsRouter.get("/user/:username", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const key = c.req.param("username").toLowerCase();
  const owner = await db(c).select({ id: users.id }).from(users).where(or(eq(users.username, key), eq(users.id, key))).limit(1);
  if (!owner[0]) throw notFound("Profile not found");
  if (!await canViewOwnerContent(c, viewer?.id ?? null, owner[0].id)) return c.json({ items: [] });
  const rows = await db(c).select(questionColumns).from(questions).innerJoin(users, eq(users.id, questions.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(eq(questions.userId, owner[0].id), eq(questions.isOpen, true), isNull(questions.deletedAt))).orderBy(desc(questions.createdAt)).limit(10);
  return c.json({ items: rows.map(questionShape).filter((q) => q.isOpen) });
});
questionsRouter.get("/:id", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const id2 = c.req.param("id");
  const rows = await db(c).select(questionColumns).from(questions).innerJoin(users, eq(users.id, questions.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(eq(questions.id, id2), isNull(questions.deletedAt))).limit(1);
  const row = rows[0];
  if (!row) throw notFound("Question not found");
  if (!await canViewOwnerContent(c, viewer?.id ?? null, row.userId)) throw notFound("Question not found");
  return c.json({ question: questionShape(row), isOwner: viewer?.id === row.userId });
});
questionsRouter.post("/", requireAuth, writeLimit8, async (c) => {
  const user = currentUser(c);
  const body = await jsonBody(c);
  const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 140) : "";
  if (!prompt) throw badRequest("Write your question first");
  const allowAnonymous = body.allowAnonymous !== false;
  const hours = Number(body.expiresInHours ?? 0);
  const expiresAt = Number.isFinite(hours) && hours > 0 ? Date.now() + Math.min(hours, 7 * 24) * 60 * 60 * 1e3 : null;
  const id2 = nextId();
  await db(c).insert(questions).values({
    id: id2,
    userId: user.id,
    prompt,
    allowAnonymous,
    isOpen: true,
    createdAt: Date.now(),
    expiresAt
  });
  return c.json({ id: id2, prompt, allowAnonymous, expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null }, 201);
});
questionsRouter.patch("/:id", requireAuth, writeLimit8, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const body = await jsonBody(c);
  const rows = await db(c).select({ userId: questions.userId }).from(questions).where(and(eq(questions.id, id2), isNull(questions.deletedAt))).limit(1);
  if (!rows[0]) throw notFound("Question not found");
  if (rows[0].userId !== user.id) throw forbidden("That question is not yours");
  const patch = {};
  if (typeof body.isOpen === "boolean") patch.isOpen = body.isOpen;
  if (typeof body.allowAnonymous === "boolean") patch.allowAnonymous = body.allowAnonymous;
  if (typeof body.prompt === "string" && body.prompt.trim()) patch.prompt = body.prompt.trim().slice(0, 140);
  if (Object.keys(patch).length > 0) await db(c).update(questions).set(patch).where(eq(questions.id, id2));
  return c.json({ ok: true, ...patch });
});
questionsRouter.delete("/:id", requireAuth, writeLimit8, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const rows = await db(c).select({ userId: questions.userId }).from(questions).where(eq(questions.id, id2)).limit(1);
  if (!rows[0]) throw notFound("Question not found");
  if (rows[0].userId !== user.id) throw forbidden("That question is not yours");
  await db(c).update(questions).set({ deletedAt: Date.now(), isOpen: false }).where(eq(questions.id, id2));
  return c.json({ ok: true });
});
questionsRouter.post("/:id/responses", requireAuth, writeLimit8, async (c) => {
  const user = currentUser(c);
  const id2 = c.req.param("id");
  const body = await jsonBody(c);
  const text3 = typeof body.body === "string" ? body.body.trim().slice(0, 600) : "";
  if (!text3) throw badRequest("Write an answer first");
  const rows = await db(c).select({
    userId: questions.userId,
    isOpen: questions.isOpen,
    allowAnonymous: questions.allowAnonymous,
    expiresAt: questions.expiresAt,
    deletedAt: questions.deletedAt,
    prompt: questions.prompt
  }).from(questions).where(eq(questions.id, id2)).limit(1);
  const question = rows[0];
  if (!question || question.deletedAt) throw notFound("Question not found");
  if (!question.isOpen || question.expiresAt && question.expiresAt < Date.now()) throw badRequest("This question is closed");
  if (question.userId === user.id) throw badRequest("You cannot answer your own question");
  if (!await canViewOwnerContent(c, user.id, question.userId)) throw notFound("Question not found");
  const wantsAnonymous = body.anonymous === true;
  if (wantsAnonymous && !question.allowAnonymous) throw badRequest("Anonymous answers are turned off for this question");
  const responseId = nextId();
  const now2 = Date.now();
  await db(c).insert(questionResponses).values({
    id: responseId,
    questionId: id2,
    userId: wantsAnonymous ? null : user.id,
    body: text3,
    isAnonymous: wantsAnonymous,
    createdAt: now2
  });
  await notify(c, {
    userId: question.userId,
    actorId: wantsAnonymous ? null : user.id,
    type: "question_response",
    entityType: "user",
    entityId: id2,
    preview: text3.slice(0, 120),
    dedupeKey: `question_response:${responseId}`
  });
  return c.json({ id: responseId, anonymous: wantsAnonymous }, 201);
});
questionsRouter.get("/:id/responses", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const id2 = c.req.param("id");
  const rows = await db(c).select({ userId: questions.userId }).from(questions).where(and(eq(questions.id, id2), isNull(questions.deletedAt))).limit(1);
  if (!rows[0] || !await canViewOwnerContent(c, viewer?.id ?? null, rows[0].userId)) throw notFound("Question not found");
  const isOwner = viewer?.id === rows[0].userId;
  const conditions = [eq(questionResponses.questionId, id2), isNull(questionResponses.deletedAt)];
  if (!isOwner) conditions.push(eq(questionResponses.isShared, true));
  const answers = await db(c).select({
    id: questionResponses.id,
    body: questionResponses.body,
    isAnonymous: questionResponses.isAnonymous,
    isShared: questionResponses.isShared,
    createdAt: questionResponses.createdAt,
    userId: users.id,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(questionResponses).leftJoin(users, eq(users.id, questionResponses.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(...conditions)).orderBy(desc(questionResponses.createdAt)).limit(100);
  return c.json({
    isOwner,
    items: answers.map((row) => ({
      id: row.id,
      body: row.body,
      isAnonymous: row.isAnonymous,
      isShared: row.isShared,
      // Anonymous answers never leak the author, even to the question owner.
      author: row.isAnonymous || !row.userId ? null : authorFrom({ ...row, authorId: row.userId }),
      createdAt: new Date(row.createdAt).toISOString()
    }))
  });
});
questionsRouter.post("/responses/:responseId/share", requireAuth, writeLimit8, async (c) => {
  const user = currentUser(c);
  const responseId = c.req.param("responseId");
  const rows = await db(c).select({ ownerId: questions.userId, isShared: questionResponses.isShared }).from(questionResponses).innerJoin(questions, eq(questions.id, questionResponses.questionId)).where(eq(questionResponses.id, responseId)).limit(1);
  const row = rows[0];
  if (!row) throw notFound("Answer not found");
  if (row.ownerId !== user.id) throw forbidden("Only the question owner can share answers");
  const isShared = !row.isShared;
  await db(c).update(questionResponses).set({ isShared }).where(eq(questionResponses.id, responseId));
  return c.json({ isShared });
});
questionsRouter.delete("/responses/:responseId", requireAuth, writeLimit8, async (c) => {
  const user = currentUser(c);
  const responseId = c.req.param("responseId");
  const rows = await db(c).select({ ownerId: questions.userId, authorId: questionResponses.userId }).from(questionResponses).innerJoin(questions, eq(questions.id, questionResponses.questionId)).where(eq(questionResponses.id, responseId)).limit(1);
  const row = rows[0];
  if (!row) throw notFound("Answer not found");
  if (row.ownerId !== user.id && row.authorId !== user.id) throw forbidden("You cannot delete that answer");
  await db(c).update(questionResponses).set({ deletedAt: Date.now() }).where(eq(questionResponses.id, responseId));
  return c.json({ ok: true });
});
var collaborationsRouter = new Hono3();
var writeLimit9 = rateLimit({ bucket: "write", limit: 60, windowMs: 60 * 1e3 });
collaborationsRouter.use("*", requireAuth);
async function postOwner(c, postId) {
  const rows = await db(c).select({ userId: posts.userId, caption: posts.caption, deletedAt: posts.deletedAt }).from(posts).where(and(eq(posts.id, postId), publishedContent(posts))).limit(1);
  const row = rows[0];
  if (!row || row.deletedAt) throw notFound("Post not found");
  return row;
}
__name(postOwner, "postOwner");
collaborationsRouter.get("/invitations", async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select({
    postId: postCollaborators.postId,
    createdAt: postCollaborators.createdAt,
    status: postCollaborators.status,
    caption: posts.caption,
    ownerId: users.id,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(postCollaborators).innerJoin(posts, eq(posts.id, postCollaborators.postId)).innerJoin(users, eq(users.id, posts.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(eq(postCollaborators.userId, user.id), eq(postCollaborators.status, "pending"), publishedContent(posts))).orderBy(desc(postCollaborators.createdAt)).limit(30);
  return c.json({
    items: rows.map((row) => ({
      postId: row.postId,
      caption: row.caption,
      createdAt: new Date(row.createdAt).toISOString(),
      from: authorFrom({
        authorId: row.ownerId,
        username: row.username,
        fullName: row.fullName,
        avatarMediaId: row.avatarMediaId,
        isVerified: row.isVerified,
        verificationColor: row.verificationColor
      })
    }))
  });
});
collaborationsRouter.get("/post/:postId", async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("postId");
  const owner = await postOwner(c, postId);
  await assertPostVisible(c, postId, user.id);
  const rows = await db(c).select({
    status: postCollaborators.status,
    userId: users.id,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(postCollaborators).innerJoin(users, eq(users.id, postCollaborators.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(eq(postCollaborators.postId, postId), user.id === owner.userId ? sql`1=1` : or(eq(postCollaborators.status, "accepted"), eq(postCollaborators.userId, user.id))));
  return c.json({
    ownerId: owner.userId,
    items: rows.map((row) => ({
      ...authorFrom({ ...row, authorId: row.userId }),
      status: row.status,
      isMine: row.userId === user.id
    }))
  });
});
collaborationsRouter.post("/:postId/accept", writeLimit9, async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("postId");
  const rows = await db(c).select({ status: postCollaborators.status }).from(postCollaborators).where(and(eq(postCollaborators.postId, postId), eq(postCollaborators.userId, user.id))).limit(1);
  if (!rows[0] || rows[0].status !== "pending") throw notFound("Invitation not found");
  const owner = await postOwner(c, postId);
  await db(c).update(postCollaborators).set({ status: "accepted", respondedAt: Date.now() }).where(and(eq(postCollaborators.postId, postId), eq(postCollaborators.userId, user.id)));
  await removeNotification(c, user.id, `collab:${postId}:${user.id}`);
  await notify(c, {
    userId: owner.userId,
    actorId: user.id,
    type: "collaboration_accepted",
    entityType: "post",
    entityId: postId,
    dedupeKey: `collab_accept:${postId}:${user.id}`
  });
  return c.json({ accepted: true, postId });
});
collaborationsRouter.post("/:postId/decline", writeLimit9, async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("postId");
  const rows = await db(c).select({ status: postCollaborators.status }).from(postCollaborators).where(and(eq(postCollaborators.postId, postId), eq(postCollaborators.userId, user.id))).limit(1);
  if (!rows[0] || rows[0].status !== "pending") throw notFound("Invitation not found");
  await db(c).delete(postCollaborators).where(and(eq(postCollaborators.postId, postId), eq(postCollaborators.userId, user.id)));
  await removeNotification(c, user.id, `collab:${postId}:${user.id}`);
  return c.json({ declined: true });
});
collaborationsRouter.delete("/:postId", writeLimit9, async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("postId");
  const owner = await postOwner(c, postId);
  if (owner.userId === user.id) throw forbidden("You own this post");
  await db(c).delete(postCollaborators).where(and(eq(postCollaborators.postId, postId), eq(postCollaborators.userId, user.id)));
  return c.json({ left: true });
});
collaborationsRouter.delete("/:postId/:userId", writeLimit9, async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("postId");
  const targetId = c.req.param("userId");
  const owner = await postOwner(c, postId);
  if (owner.userId !== user.id) throw forbidden("Only the post owner can do that");
  await db(c).delete(postCollaborators).where(and(eq(postCollaborators.postId, postId), eq(postCollaborators.userId, targetId)));
  return c.json({ removed: true });
});
var profilesRouter = new Hono3();
var writeLimit10 = rateLimit({ bucket: "write", limit: 60, windowMs: 60 * 1e3 });
var THEMES2 = /* @__PURE__ */ new Set(["default", "navy", "mint", "sunset", "mono"]);
var LAYOUTS = /* @__PURE__ */ new Set(["grid", "compact"]);
function parseLinks(raw2) {
  if (!Array.isArray(raw2)) return [];
  const out = [];
  for (const entry of raw2.slice(0, 3)) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry;
    const url = typeof item.url === "string" ? item.url.trim() : "";
    if (!/^https?:\/\/[^\s]+$/i.test(url) || url.length > 300) continue;
    const label = typeof item.label === "string" ? item.label.trim().slice(0, 40) : "";
    out.push({ label: label || new URL(url).hostname.replace(/^www\./, ""), url });
  }
  return out;
}
__name(parseLinks, "parseLinks");
function parseBadges(raw2) {
  if (!Array.isArray(raw2)) return [];
  return raw2.filter((value) => typeof value === "string").map((value) => value.trim().slice(0, 20)).filter(Boolean).slice(0, 3);
}
__name(parseBadges, "parseBadges");
function parseJsonArray(raw2) {
  try {
    const parsed = JSON.parse(raw2);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
__name(parseJsonArray, "parseJsonArray");
async function targetIdByUsername(c, key) {
  const rows = await db(c).select({ id: users.id }).from(users).where(or(eq(users.username, key.toLowerCase()), eq(users.id, key))).limit(1);
  if (!rows[0]) throw notFound("Profile not found");
  return rows[0].id;
}
__name(targetIdByUsername, "targetIdByUsername");
async function customizationFor(c, userId) {
  const rows = await db(c).select().from(profileCustomizations).where(eq(profileCustomizations.userId, userId)).limit(1);
  const row = rows[0];
  return {
    accent: row?.accent ?? "",
    theme: row?.theme ?? "default",
    layout: row?.layout ?? "grid",
    favouriteSong: row?.favouriteSong ?? "",
    links: parseLinks(parseJsonArray(row?.links ?? "[]")),
    badges: parseBadges(parseJsonArray(row?.badges ?? "[]")),
    isCustomized: Boolean(row)
  };
}
__name(customizationFor, "customizationFor");
profilesRouter.put("/me/customization", requireAuth, writeLimit10, async (c) => {
  const user = currentUser(c);
  const body = await jsonBody(c);
  const existing = await db(c).select().from(profileCustomizations).where(eq(profileCustomizations.userId, user.id)).limit(1);
  const accent = typeof body.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(body.accent) ? body.accent : "";
  const theme = typeof body.theme === "string" && THEMES2.has(body.theme) ? body.theme : "default";
  const layout = typeof body.layout === "string" && LAYOUTS.has(body.layout) ? body.layout : "grid";
  const favouriteSong = typeof body.favouriteSong === "string" ? body.favouriteSong.trim().slice(0, 120) : "";
  const links = parseLinks(body.links);
  const badges = parseBadges(body.badges);
  const now2 = Date.now();
  const values2 = {
    userId: user.id,
    accent,
    theme,
    layout,
    favouriteSong,
    links: JSON.stringify(links),
    badges: JSON.stringify(badges),
    updatedAt: now2
  };
  void existing;
  await db(c).insert(profileCustomizations).values(values2).onConflictDoUpdate({ target: profileCustomizations.userId, set: values2 });
  return c.json({ customization: await customizationFor(c, user.id) });
});
profilesRouter.delete("/me/customization", requireAuth, writeLimit10, async (c) => {
  const user = currentUser(c);
  await db(c).delete(profileCustomizations).where(eq(profileCustomizations.userId, user.id));
  await db(c).delete(profileFeaturedPosts).where(eq(profileFeaturedPosts.userId, user.id));
  return c.json({ customization: await customizationFor(c, user.id), featured: [] });
});
profilesRouter.post("/me/featured/:postId", requireAuth, writeLimit10, async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("postId");
  const rows = await db(c).select({ userId: posts.userId, deletedAt: posts.deletedAt }).from(posts).where(and(eq(posts.id, postId), publishedContent(posts))).limit(1);
  const post2 = rows[0];
  if (!post2 || post2.deletedAt) throw notFound("Post not found");
  if (post2.userId !== user.id) throw forbidden("You can only feature your own posts");
  const count3 = await db(c).select({ n: sql`count(*)` }).from(profileFeaturedPosts).where(eq(profileFeaturedPosts.userId, user.id));
  if (Number(count3[0]?.n ?? 0) >= 6) throw badRequest("You can feature up to 6 posts");
  await db(c).insert(profileFeaturedPosts).values({ userId: user.id, postId, position: Number(count3[0]?.n ?? 0), createdAt: Date.now() }).onConflictDoNothing();
  return c.json({ featured: true });
});
profilesRouter.delete("/me/featured/:postId", requireAuth, writeLimit10, async (c) => {
  const user = currentUser(c);
  await db(c).delete(profileFeaturedPosts).where(and(eq(profileFeaturedPosts.userId, user.id), eq(profileFeaturedPosts.postId, c.req.param("postId"))));
  return c.json({ featured: false });
});
profilesRouter.post("/:username{[a-zA-Z0-9_.]{2,30}}/visit", requireAuth, async (c) => {
  const viewer = currentUser(c);
  const targetId = await targetIdByUsername(c, c.req.param("username"));
  if (targetId === viewer.id) return c.json({ recorded: false, reason: "self" });
  if (await isBlocked(c, viewer.id, targetId)) return c.json({ recorded: false, reason: "blocked" });
  const [ownerSettings] = await db(c).select({ enabled: profileVisitorSettings.enabled }).from(profileVisitorSettings).where(eq(profileVisitorSettings.userId, targetId)).limit(1);
  if (ownerSettings && ownerSettings.enabled === false) return c.json({ recorded: false, reason: "disabled" });
  const [viewerSettings] = await db(c).select({ hidden: profileVisitorSettings.hidden }).from(profileVisitorSettings).where(eq(profileVisitorSettings.userId, viewer.id)).limit(1);
  if (viewerSettings?.hidden) return c.json({ recorded: false, reason: "hidden" });
  if (!await canViewOwnerContent(c, viewer.id, targetId)) return c.json({ recorded: false, reason: "private" });
  const now2 = Date.now();
  const recent = await db(c).select({ id: profileVisits.id, visitedAt: profileVisits.visitedAt }).from(profileVisits).where(and(eq(profileVisits.profileUserId, targetId), eq(profileVisits.visitorId, viewer.id))).orderBy(desc(profileVisits.visitedAt)).limit(1);
  if (recent[0] && now2 - recent[0].visitedAt < 30 * 60 * 1e3) {
    await db(c).update(profileVisits).set({ visitedAt: now2 }).where(eq(profileVisits.id, recent[0].id));
    return c.json({ recorded: true, updated: true });
  }
  await db(c).insert(profileVisits).values({ id: nextId(), profileUserId: targetId, visitorId: viewer.id, visitedAt: now2 });
  return c.json({ recorded: true, updated: false }, 201);
});
profilesRouter.get("/me/visitors", requireAuth, async (c) => {
  const user = currentUser(c);
  const [settings] = await db(c).select({ enabled: profileVisitorSettings.enabled, hidden: profileVisitorSettings.hidden }).from(profileVisitorSettings).where(eq(profileVisitorSettings.userId, user.id)).limit(1);
  const limit = Math.min(Math.max(Number(c.req.query("limit") ?? 30), 1), 50);
  const cursor = decodeCursor(c.req.query("cursor"));
  const conditions = [eq(profileVisits.profileUserId, user.id), sql`not exists (select 1 from blocks b where (b.blocker_id = ${user.id} and b.blocked_id = ${profileVisits.visitorId}) or (b.blocker_id = ${profileVisits.visitorId} and b.blocked_id = ${user.id}))`];
  if (cursor) conditions.push(lt(profileVisits.visitedAt, cursor.createdAt));
  const rows = await db(c).select({
    id: profileVisits.id,
    visitedAt: profileVisits.visitedAt,
    visitorId: users.id,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(profileVisits).innerJoin(users, eq(users.id, profileVisits.visitorId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(and(...conditions)).orderBy(desc(profileVisits.visitedAt)).limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return c.json({
    enabled: settings?.enabled ?? true,
    hidden: settings?.hidden ?? false,
    items: page.map((row) => ({
      ...authorFrom({ ...row, authorId: row.visitorId }),
      visitedAt: new Date(row.visitedAt).toISOString()
    })),
    nextCursor: rows.length > limit && last ? encodeCursor(last.visitedAt, last.id) : null
  });
});
profilesRouter.get("/me/visitor-settings", requireAuth, async (c) => {
  const user = currentUser(c);
  const [settings] = await db(c).select({ enabled: profileVisitorSettings.enabled, hidden: profileVisitorSettings.hidden }).from(profileVisitorSettings).where(eq(profileVisitorSettings.userId, user.id)).limit(1);
  return c.json({ enabled: settings?.enabled ?? true, hidden: settings?.hidden ?? false });
});
profilesRouter.put("/me/visitor-settings", requireAuth, writeLimit10, async (c) => {
  const user = currentUser(c);
  const body = await jsonBody(c);
  const enabled = typeof body.enabled === "boolean" ? body.enabled : true;
  const hidden = typeof body.hidden === "boolean" ? body.hidden : false;
  await db(c).insert(profileVisitorSettings).values({ userId: user.id, enabled, hidden, updatedAt: Date.now() }).onConflictDoUpdate({
    target: profileVisitorSettings.userId,
    set: { enabled, hidden, updatedAt: Date.now() }
  });
  return c.json({ enabled, hidden });
});
profilesRouter.get("/me/featured-options", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select({ postId: posts.id, createdAt: posts.createdAt }).from(posts).where(and(eq(posts.userId, user.id), publishedContent(posts), sql`posts.circle_id is null`)).orderBy(desc(posts.createdAt)).limit(30);
  const ids = rows.map((row) => row.postId);
  const mediaRows = ids.length ? await db(c).select({ postId: postMedia.postId, mediaId: media.id, kind: media.kind }).from(postMedia).innerJoin(media, eq(media.id, postMedia.mediaId)).where(inArray(postMedia.postId, ids)).orderBy(postMedia.position) : [];
  const featured = await db(c).select({ postId: profileFeaturedPosts.postId }).from(profileFeaturedPosts).where(eq(profileFeaturedPosts.userId, user.id));
  const featuredIds = new Set(featured.map((row) => row.postId));
  const firstMedia = /* @__PURE__ */ new Map();
  for (const row of mediaRows) {
    if (!firstMedia.has(row.postId)) firstMedia.set(row.postId, { id: row.mediaId, kind: row.kind });
  }
  return c.json({
    items: rows.map((row) => {
      const m = firstMedia.get(row.postId);
      return {
        postId: row.postId,
        thumbUrl: m ? thumbUrl(m.id) : null,
        kind: m?.kind ?? null,
        createdAt: new Date(row.createdAt).toISOString(),
        featured: featuredIds.has(row.postId)
      };
    })
  });
});
profilesRouter.get("/:username{[a-zA-Z0-9_.]{2,30}}", optionalAuth, async (c) => {
  const viewer = c.get("user");
  const userId = await targetIdByUsername(c, c.req.param("username"));
  const canView = await canViewOwnerContent(c, viewer?.id ?? null, userId);
  if (!canView) return c.json({ customization: null, featured: [], locked: true });
  const featuredRows = await db(c).select({ postId: profileFeaturedPosts.postId, position: profileFeaturedPosts.position }).from(profileFeaturedPosts).where(eq(profileFeaturedPosts.userId, userId)).orderBy(profileFeaturedPosts.position).limit(6);
  const featured = [];
  for (const row of featuredRows) {
    const post2 = await getPost(c, row.postId, viewer?.id ?? null);
    if (post2) featured.push(post2);
  }
  const settings = await db(c).select({ enabled: profileVisitorSettings.enabled }).from(profileVisitorSettings).where(eq(profileVisitorSettings.userId, userId)).limit(1);
  return c.json({
    customization: await customizationFor(c, userId),
    featured,
    visitorsEnabled: settings[0]?.enabled ?? true,
    isSelf: viewer?.id === userId,
    locked: false
  });
});
var insightsRouter = new Hono3();
var writeLimit11 = rateLimit({ bucket: "write", limit: 60, windowMs: 60 * 1e3 });
function todayParts() {
  const now2 = /* @__PURE__ */ new Date();
  const month = String(now2.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now2.getUTCDate()).padStart(2, "0");
  return { month, day, key: `${month}-${day}` };
}
__name(todayParts, "todayParts");
async function memoriesPrefs(c, userId) {
  const rows = await db(c).select().from(memoriesPreferences).where(eq(memoriesPreferences.userId, userId)).limit(1);
  const row = rows[0];
  let hidden = [];
  try {
    const parsed = JSON.parse(row?.hiddenDates ?? "[]");
    if (Array.isArray(parsed)) hidden = parsed.filter((v) => typeof v === "string");
  } catch {
    hidden = [];
  }
  return { enabled: row?.enabled ?? true, hidden };
}
__name(memoriesPrefs, "memoriesPrefs");
insightsRouter.get("/memories", requireAuth, async (c) => {
  const user = currentUser(c);
  const prefs = await memoriesPrefs(c, user.id);
  const { month, day, key } = todayParts();
  if (!prefs.enabled) return c.json({ enabled: false, hidden: prefs.hidden.includes(key), items: [] });
  const startOfToday = /* @__PURE__ */ new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  const rows = await db(c).select({ id: posts.id, createdAt: posts.createdAt }).from(posts).where(
    and(
      eq(posts.userId, user.id),
      publishedContent(posts),
      sql`posts.circle_id is null`,
      eq(posts.isArchived, false),
      sql`strftime('%m-%d', ${posts.createdAt} / 1000, 'unixepoch') = ${`${month}-${day}`}`,
      sql`${posts.createdAt} < ${startOfToday.getTime()}`
    )
  ).orderBy(desc(posts.createdAt)).limit(30);
  const items = [];
  for (const row of rows) {
    const post2 = await getPost(c, row.id, user.id);
    if (post2) items.push(post2);
  }
  if (items.length > 0) {
    await notify(c, {
      userId: user.id,
      actorId: null,
      type: "memory",
      entityType: "post",
      entityId: items[0].id,
      preview: `${items.length} ${items.length === 1 ? "memory" : "memories"} from this day`,
      dedupeKey: `memory:${key}:${(/* @__PURE__ */ new Date()).getUTCFullYear()}`
    });
  }
  return c.json({ enabled: true, hidden: prefs.hidden.includes(key), dateKey: key, items });
});
insightsRouter.get("/memories/all", requireAuth, async (c) => {
  const user = currentUser(c);
  const prefs = await memoriesPrefs(c, user.id);
  if (!prefs.enabled) return c.json({ enabled: false, groups: [] });
  const rows = await db(c).select({
    id: posts.id,
    createdAt: posts.createdAt,
    dayKey: sql`strftime('%m-%d', ${posts.createdAt} / 1000, 'unixepoch')`
  }).from(posts).where(
    and(
      eq(posts.userId, user.id),
      publishedContent(posts),
      sql`posts.circle_id is null`,
      eq(posts.isArchived, false),
      sql`${posts.createdAt} < ${Date.now() - 24 * 60 * 60 * 1e3}`
    )
  ).orderBy(desc(posts.createdAt)).limit(400);
  const byDay = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const list = byDay.get(row.dayKey) ?? [];
    list.push({ id: row.id, createdAt: row.createdAt });
    byDay.set(row.dayKey, list);
  }
  const groups = [];
  for (const [dayKey, entries] of byDay) {
    if (prefs.hidden.includes(dayKey)) continue;
    const years = new Set(entries.map((entry) => new Date(entry.createdAt).getUTCFullYear()));
    if (years.size < 1) continue;
    const items = [];
    for (const entry of entries.slice(0, 4)) {
      const post2 = await getPost(c, entry.id, user.id);
      if (post2) items.push(post2);
    }
    if (items.length === 0) continue;
    groups.push({ dayKey, years: [...years].sort((a, b) => b - a), items });
  }
  groups.sort((a, b) => a.dayKey < b.dayKey ? -1 : 1);
  return c.json({ enabled: true, groups });
});
insightsRouter.put("/memories/preferences", requireAuth, writeLimit11, async (c) => {
  const user = currentUser(c);
  const body = await jsonBody(c);
  const enabled = typeof body.enabled === "boolean" ? body.enabled : true;
  const current = await memoriesPrefs(c, user.id);
  await db(c).insert(memoriesPreferences).values({ userId: user.id, enabled, hiddenDates: JSON.stringify(current.hidden), updatedAt: Date.now() }).onConflictDoUpdate({
    target: memoriesPreferences.userId,
    set: { enabled, updatedAt: Date.now() }
  });
  return c.json({ enabled });
});
insightsRouter.post("/memories/hide", requireAuth, writeLimit11, async (c) => {
  const user = currentUser(c);
  const body = await jsonBody(c);
  const dayKey = typeof body.dayKey === "string" ? body.dayKey : "";
  if (!/^\d{2}-\d{2}$/.test(dayKey)) throw badRequest("Invalid date");
  const prefs = await memoriesPrefs(c, user.id);
  const hidden = Array.from(/* @__PURE__ */ new Set([...prefs.hidden, dayKey]));
  await db(c).insert(memoriesPreferences).values({ userId: user.id, enabled: prefs.enabled, hiddenDates: JSON.stringify(hidden), updatedAt: Date.now() }).onConflictDoUpdate({
    target: memoriesPreferences.userId,
    set: { hiddenDates: JSON.stringify(hidden), updatedAt: Date.now() }
  });
  return c.json({ hidden });
});
insightsRouter.post("/memories/:postId/reshare", requireAuth, writeLimit11, async (c) => {
  const user = currentUser(c);
  const postId = c.req.param("postId");
  const original = await c.env.DB.prepare("SELECT 1 FROM posts WHERE id = ? AND user_id = ? AND NOT EXISTS(SELECT 1 FROM moderation_cases mc WHERE mc.kind='post' AND mc.target_id=posts.id AND mc.state IN ('UNDER_REVIEW','REMOVED')) AND circle_id IS NULL AND deleted_at IS NULL AND is_archived = 0").bind(postId, user.id).first();
  if (!original) throw notFound("Memory not found");
  await db(c).insert(reposts).values({ postId, userId: user.id, createdAt: Date.now() }).onConflictDoNothing();
  return c.json({ reshared: true, repostId: postId });
});
var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function yearRange(year) {
  return { start: Date.UTC(year, 0, 1), end: Date.UTC(year + 1, 0, 1) };
}
__name(yearRange, "yearRange");
async function computeWrapped(c, userId, year) {
  const { start, end } = yearRange(year);
  const conn = db(c);
  const [postCount] = await conn.select({ n: sql`count(*)` }).from(posts).where(
    and(
      eq(posts.userId, userId),
      publishedContent(posts),
      sql`posts.circle_id is null`,
      sql`${posts.createdAt} >= ${start}`,
      sql`${posts.createdAt} < ${end}`
    )
  );
  const [likesReceived] = await conn.select({ n: sql`count(*)` }).from(postLikes).innerJoin(posts, eq(posts.id, postLikes.postId)).where(
    and(
      eq(posts.userId, userId),
      publishedContent(posts),
      sql`${postLikes.createdAt} >= ${start}`,
      sql`${postLikes.createdAt} < ${end}`
    )
  );
  const [commentsReceived] = await conn.select({ n: sql`count(*)` }).from(comments).innerJoin(posts, eq(posts.id, comments.postId)).where(
    and(
      eq(posts.userId, userId),
      publishedContent(posts),
      isNull(comments.deletedAt),
      sql`${comments.createdAt} >= ${start}`,
      sql`${comments.createdAt} < ${end}`
    )
  );
  const [followersGained] = await conn.select({ n: sql`count(*)` }).from(follows).where(
    and(
      eq(follows.followingId, userId),
      sql`${follows.createdAt} >= ${start}`,
      sql`${follows.createdAt} < ${end}`
    )
  );
  const [storiesCount] = await conn.select({ n: sql`count(*)` }).from(stories).where(
    and(
      eq(stories.userId, userId),
      isNull(stories.deletedAt),
      sql`${stories.createdAt} >= ${start}`,
      sql`${stories.createdAt} < ${end}`
    )
  );
  const [messagesSent] = await conn.select({ n: sql`count(*)` }).from(messages).where(
    and(
      eq(messages.senderId, userId),
      isNull(messages.deletedAt),
      sql`${messages.createdAt} >= ${start}`,
      sql`${messages.createdAt} < ${end}`
    )
  );
  const [reelViews2] = await conn.select({ n: sql`coalesce(sum(${reels.viewCount}), 0)` }).from(reels).where(
    and(
      eq(reels.userId, userId),
      publishedContent(reels),
      sql`${reels.createdAt} >= ${start}`,
      sql`${reels.createdAt} < ${end}`
    )
  );
  const mostLiked = await conn.select({ id: posts.id, likeCount: posts.likeCount, caption: posts.caption }).from(posts).where(
    and(
      eq(posts.userId, userId),
      publishedContent(posts),
      sql`posts.circle_id is null`,
      sql`${posts.createdAt} >= ${start}`,
      sql`${posts.createdAt} < ${end}`
    )
  ).orderBy(desc(posts.likeCount)).limit(1);
  const monthRows = await conn.select({
    month: sql`cast(strftime('%m', ${posts.createdAt} / 1000, 'unixepoch') as integer)`,
    n: sql`count(*)`
  }).from(posts).where(
    and(
      eq(posts.userId, userId),
      publishedContent(posts),
      sql`${posts.createdAt} >= ${start}`,
      sql`${posts.createdAt} < ${end}`
    )
  ).groupBy(sql`strftime('%m', ${posts.createdAt} / 1000, 'unixepoch')`).orderBy(desc(sql`count(*)`)).limit(1);
  const likerRows = await conn.select({ actorId: postLikes.userId, n: sql`count(*)` }).from(postLikes).innerJoin(posts, eq(posts.id, postLikes.postId)).where(
    and(
      eq(posts.userId, userId),
      publishedContent(posts),
      sql`${postLikes.createdAt} >= ${start}`,
      sql`${postLikes.createdAt} < ${end}`
    )
  ).groupBy(postLikes.userId);
  const commenterRows = await conn.select({ actorId: comments.userId, n: sql`count(*)` }).from(comments).innerJoin(posts, eq(posts.id, comments.postId)).where(
    and(
      eq(posts.userId, userId),
      publishedContent(posts),
      isNull(comments.deletedAt),
      sql`${comments.createdAt} >= ${start}`,
      sql`${comments.createdAt} < ${end}`
    )
  ).groupBy(comments.userId);
  const interactionByUser = /* @__PURE__ */ new Map();
  for (const row of [...likerRows, ...commenterRows]) {
    if (!row.actorId || row.actorId === userId) continue;
    interactionByUser.set(row.actorId, (interactionByUser.get(row.actorId) ?? 0) + Number(row.n));
  }
  const topIds = [...interactionByUser.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id2]) => id2);
  const friendRows = topIds.length ? await conn.select({
    userId: users.id,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId,
    isVerified: users.isVerified,
    verificationColor: users.verificationColor
  }).from(users).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(inArray(users.id, topIds)) : [];
  const topFriends = topIds.map((id2) => {
    const row = friendRows.find((friend) => friend.userId === id2);
    if (!row) return null;
    return { ...row, n: interactionByUser.get(id2) ?? 0 };
  }).filter((row) => Boolean(row));
  const stats = [];
  if (Number(postCount?.n ?? 0) > 0)
    stats.push({ key: "posts", label: "posts published", value: Number(postCount.n) });
  if (Number(likesReceived?.n ?? 0) > 0)
    stats.push({ key: "likes", label: "likes received", value: Number(likesReceived.n) });
  if (Number(commentsReceived?.n ?? 0) > 0)
    stats.push({ key: "comments", label: "comments received", value: Number(commentsReceived.n) });
  if (Number(followersGained?.n ?? 0) > 0)
    stats.push({ key: "followers", label: "new followers", value: Number(followersGained.n) });
  if (Number(storiesCount?.n ?? 0) > 0)
    stats.push({ key: "stories", label: "stories shared", value: Number(storiesCount.n) });
  if (Number(messagesSent?.n ?? 0) > 0)
    stats.push({ key: "messages", label: "messages sent", value: Number(messagesSent.n) });
  if (Number(reelViews2?.n ?? 0) > 0)
    stats.push({ key: "views", label: "reel views", value: Number(reelViews2.n) });
  if (monthRows[0] && Number(monthRows[0].n) > 0) {
    stats.push({
      key: "month",
      label: "most active month",
      value: MONTHS[Number(monthRows[0].month) - 1] ?? "\u2014",
      extra: `${Number(monthRows[0].n)} posts`
    });
  }
  let highlight = null;
  if (mostLiked[0] && mostLiked[0].likeCount > 0) {
    const mediaRows = await conn.select({ mediaId: postMedia.mediaId }).from(postMedia).where(eq(postMedia.postId, mostLiked[0].id)).limit(1);
    highlight = {
      postId: mostLiked[0].id,
      caption: mostLiked[0].caption,
      likeCount: mostLiked[0].likeCount,
      thumbUrl: mediaRows[0] ? thumbUrl(mediaRows[0].mediaId) : null
    };
  }
  return {
    year,
    hasData: stats.length > 0,
    stats,
    highlight,
    friends: topFriends.map((row) => ({
      ...authorFrom({ ...row, authorId: row.userId }),
      interactions: Number(row.n)
    }))
  };
}
__name(computeWrapped, "computeWrapped");
insightsRouter.get("/wrapped/years", requireAuth, async (c) => {
  const user = currentUser(c);
  const rows = await db(c).select({ year: sql`cast(strftime('%Y', ${posts.createdAt} / 1000, 'unixepoch') as integer)` }).from(posts).where(and(eq(posts.userId, user.id), publishedContent(posts))).groupBy(sql`strftime('%Y', ${posts.createdAt} / 1000, 'unixepoch')`).orderBy(desc(sql`strftime('%Y', ${posts.createdAt} / 1000, 'unixepoch')`));
  const shares = await db(c).select({ year: wrappedShares.year, token: wrappedShares.token }).from(wrappedShares).where(eq(wrappedShares.userId, user.id));
  const tokenByYear = new Map(shares.map((row) => [row.year, row.token]));
  return c.json({
    years: rows.map((row) => ({ year: Number(row.year), shareToken: tokenByYear.get(Number(row.year)) ?? null }))
  });
});
insightsRouter.get("/wrapped/:year", requireAuth, async (c) => {
  const user = currentUser(c);
  const year = Number(c.req.param("year"));
  if (!Number.isInteger(year) || year < 2015 || year > (/* @__PURE__ */ new Date()).getUTCFullYear()) throw badRequest("Invalid year");
  const [profile3] = await db(c).select({
    userId: users.id,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId
  }).from(users).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(eq(users.id, user.id)).limit(1);
  const share = await db(c).select({ token: wrappedShares.token }).from(wrappedShares).where(and(eq(wrappedShares.userId, user.id), eq(wrappedShares.year, year))).limit(1);
  return c.json({
    ...await computeWrapped(c, user.id, year),
    author: profile3 ? authorFrom({ ...profile3, authorId: profile3.userId }) : null,
    shareToken: share[0]?.token ?? null
  });
});
insightsRouter.post("/wrapped/:year/share", requireAuth, writeLimit11, async (c) => {
  const user = currentUser(c);
  const year = Number(c.req.param("year"));
  if (!Number.isInteger(year) || year < 2015 || year > (/* @__PURE__ */ new Date()).getUTCFullYear()) throw badRequest("Invalid year");
  const wrapped = await computeWrapped(c, user.id, year);
  if (!wrapped.hasData) throw badRequest("Nothing to share for that year yet");
  const existing = await db(c).select({ token: wrappedShares.token }).from(wrappedShares).where(and(eq(wrappedShares.userId, user.id), eq(wrappedShares.year, year))).limit(1);
  if (existing[0]) return c.json({ token: existing[0].token, year });
  const token = nextId();
  await db(c).insert(wrappedShares).values({ token, userId: user.id, year, createdAt: Date.now() });
  return c.json({ token, year }, 201);
});
insightsRouter.get("/wrapped/card/:token", optionalAuth, async (c) => {
  const token = c.req.param("token");
  const rows = await db(c).select({
    userId: wrappedShares.userId,
    year: wrappedShares.year,
    username: users.username,
    fullName: users.fullName,
    avatarMediaId: userProfiles.avatarMediaId
  }).from(wrappedShares).innerJoin(users, eq(users.id, wrappedShares.userId)).leftJoin(userProfiles, eq(userProfiles.userId, users.id)).where(eq(wrappedShares.token, token)).limit(1);
  const row = rows[0];
  if (!row) throw notFound("Card not found");
  const wrapped = await computeWrapped(c, row.userId, row.year);
  if (wrapped.highlight?.postId && !await getPost(c, wrapped.highlight.postId, c.get("user")?.id ?? null)) wrapped.highlight = null;
  return c.json({
    ...wrapped,
    author: { username: row.username, fullName: row.fullName, avatarUrl: row.avatarMediaId ? `/media/${row.avatarMediaId}?variant=avatar` : null }
  });
});
app.route("/api/collections", collectionsRouter);
app.route("/api/notes", notesRouter);
app.route("/api/questions", questionsRouter);
app.route("/api/collaborations", collaborationsRouter);
app.route("/api/profile", profilesRouter);
app.route("/api/insights", insightsRouter);


// >>> alix referrals router >>>
// Referral programme router. Spliced into the deployed bundle before app.onError.
var alixReferralsGoal = 16;
var alixReferralsRouter = new Hono3();
alixReferralsRouter.use("*", requireAuth);

function alixRefBase(fullName, username) {
  var base = String(fullName || "").toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
  if (!base) base = String(username || "user").toLowerCase().replace(/[^a-z0-9]+/g, ".");
  base = base.slice(0, 24).replace(/\.+$/g, "");
  return base || "user";
}

function alixRefSuffix(len) {
  var chars = "abcdefghijkmnpqrstuvwxyz23456789";
  var out = "";
  for (var i = 0; i < len; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

async function alixEnsureReferralCode(c, userId) {
  var row = await c.env.DB.prepare("SELECT referral_code FROM users WHERE id = ?").bind(userId).first();
  if (row && row.referral_code) return row.referral_code;
  var account = await c.env.DB.prepare("SELECT username, full_name FROM users WHERE id = ?").bind(userId).first();
  if (!account) return null;
  var base = alixRefBase(account.full_name, account.username);
  for (var attempt = 0; attempt < 8; attempt++) {
    var code = base + "." + alixRefSuffix(4);
    try {
      await c.env.DB.prepare(
        "UPDATE users SET referral_code = ? WHERE id = ? AND (referral_code IS NULL OR referral_code = '')"
      ).bind(code, userId).run();
    } catch (err) {
      continue; // unique collision, try another suffix
    }
    var check = await c.env.DB.prepare("SELECT referral_code FROM users WHERE id = ?").bind(userId).first();
    if (check && check.referral_code) return check.referral_code;
  }
  return null;
}

async function alixReferralCount(c, userId) {
  var row = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM referrals WHERE referrer_id = ?").bind(userId).first();
  return row ? Number(row.n) || 0 : 0;
}

async function alixMaybeVerify(c, userId) {
  var count = await alixReferralCount(c, userId);
  if (count < alixReferralsGoal) return count;
  await c.env.DB.prepare(
    "UPDATE users SET is_verified = 1, verification_color = 'green', updated_at = ? WHERE id = ? AND is_verified = 0"
  ).bind(Date.now(), userId).run();
  return count;
}

alixReferralsRouter.get("/", async (c) => {
  var user = currentUser(c);
  var code = await alixEnsureReferralCode(c, user.id);
  var count = await alixReferralCount(c, user.id);
  var claimed = await c.env.DB.prepare("SELECT referrer_id FROM referrals WHERE referred_id = ?").bind(user.id).first();
  var account = await c.env.DB.prepare("SELECT is_verified, verification_color, created_at FROM users WHERE id = ?").bind(user.id).first();
  return c.json({
    ok: true,
    code: code || "",
    count: count,
    goal: alixReferralsGoal,
    verified: Boolean(account && account.is_verified),
    badgeColor: (account && account.verification_color) || "blue",
    claimed: Boolean(claimed),
    joinedAt: account ? account.created_at : null
  });
});

alixReferralsRouter.post("/claim", async (c) => {
  var user = currentUser(c);
  var body = await c.req.json().catch(function () { return {}; });
  var code = String(body.code || "").trim().toLowerCase();
  if (!code) return c.json({ ok: false, error: "Enter a referral code." }, 400);

  var me = await c.env.DB.prepare("SELECT referral_code, created_at FROM users WHERE id = ?").bind(user.id).first();
  if (me && me.referral_code && String(me.referral_code).toLowerCase() === code) {
    return c.json({ ok: false, error: "That is your own referral code." }, 400);
  }
  var existing = await c.env.DB.prepare("SELECT id FROM referrals WHERE referred_id = ?").bind(user.id).first();
  if (existing) return c.json({ ok: false, error: "You have already used a referral code." }, 409);
  if (me && me.created_at && Date.now() - Number(me.created_at) > 30 * 24 * 60 * 60 * 1000) {
    return c.json({ ok: false, error: "Referral codes can only be claimed within 30 days of joining." }, 400);
  }

  var referrer = await c.env.DB.prepare("SELECT id FROM users WHERE lower(referral_code) = ?").bind(code).first();
  if (!referrer) return c.json({ ok: false, error: "That referral code does not exist." }, 404);
  if (referrer.id === user.id) return c.json({ ok: false, error: "That is your own referral code." }, 400);

  try {
    await c.env.DB.prepare(
      "INSERT INTO referrals (id, referrer_id, referred_id, code, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), referrer.id, user.id, code, Date.now()).run();
  } catch (err) {
    return c.json({ ok: false, error: "You have already used a referral code." }, 409);
  }

  var count = await alixMaybeVerify(c, referrer.id);
  return c.json({ ok: true, count: count, goal: alixReferralsGoal });
});

app.route("/api/referrals", alixReferralsRouter);

// <<< alix referrals router <<<

// >>> alix accounts router >>>
// Multi-account support: remembers up to five signed-in sessions on this device
// and can switch the active one. Tokens live in an httpOnly cookie, so page
// scripts can never read them.
var alixAccountsCookie = "alix_accounts";
var alixAccountsMax = 5;
var alixAccountsRouter = new Hono3();
alixAccountsRouter.use("*", requireAuth);

function alixAccountsOptions(c) {
  var secure = new URL(c.env.APP_ORIGIN).protocol === "https:";
  return {
    httpOnly: true,
    secure: secure,
    sameSite: secure ? "none" : "Lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90
  };
}

function alixReadAccounts(c) {
  var raw = getCookie(c, alixAccountsCookie);
  if (!raw) return [];
  try {
    var parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(function (entry) {
      return entry && typeof entry.t === "string" && typeof entry.u === "string";
    }).slice(0, alixAccountsMax);
  } catch (err) {
    return [];
  }
}

function alixWriteAccounts(c, list) {
  setCookie(c, alixAccountsCookie, JSON.stringify(list.slice(0, alixAccountsMax)), alixAccountsOptions(c));
}

async function alixSessionAccount(c, token) {
  if (!token) return null;
  var hash = await sha256Hex(token);
  var row = await c.env.DB.prepare(
    `SELECT s.user_id AS user_id, s.expires_at AS expires_at,
            u.username AS username, u.full_name AS full_name,
            u.is_verified AS is_verified, u.verification_color AS verification_color,
            p.avatar_media_id AS avatar_media_id
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
      WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND u.status = 'active'
      LIMIT 1`
  ).bind(hash, Date.now()).first();
  if (!row) return null;
  return {
    token: token,
    userId: row.user_id,
    username: row.username,
    fullName: row.full_name,
    avatarUrl: mediaUrl(row.avatar_media_id ?? null),
    isVerified: Boolean(row.is_verified),
    badgeColor: row.verification_color || "blue",
    expiresAt: row.expires_at
  };
}

alixAccountsRouter.post("/remember", async (c) => {
  var user = currentUser(c);
  var token = readSessionCookie(c);
  if (!token) return c.json({ ok: false }, 400);
  var list = alixReadAccounts(c).filter(function (entry) {
    return entry.u !== user.id && entry.t !== token;
  });
  if (list.length >= alixAccountsMax) {
    return c.json({ ok: false, error: "You have reached the account limit. Sign out of an account on this device first." }, 409);
  }
  list.unshift({ u: user.id, t: token });
  alixWriteAccounts(c, list);
  return c.json({ ok: true });
});

alixAccountsRouter.get("/", async (c) => {
  var current = readSessionCookie(c);
  var stored = alixReadAccounts(c);
  var items = [];
  var kept = [];
  for (var i = 0; i < stored.length; i++) {
    var account = await alixSessionAccount(c, stored[i].t);
    if (!account) continue;
    kept.push({ u: account.userId, t: account.token });
    items.push({
      userId: account.userId,
      username: account.username,
      fullName: account.fullName,
      avatarUrl: account.avatarUrl,
      isVerified: account.isVerified,
      badgeColor: account.badgeColor,
      active: account.token === current
    });
  }
  if (kept.length !== stored.length) alixWriteAccounts(c, kept);
  return c.json({ ok: true, items: items, max: alixAccountsMax });
});

alixAccountsRouter.post("/switch", async (c) => {
  var body = await c.req.json().catch(function () { return {}; });
  var userId = String(body.userId || "");
  if (!userId) return c.json({ ok: false, error: "Choose an account." }, 400);
  var stored = alixReadAccounts(c);
  for (var i = 0; i < stored.length; i++) {
    if (stored[i].u !== userId) continue;
    var account = await alixSessionAccount(c, stored[i].t);
    if (!account) continue;
    var maxAge = Math.max(60, Math.floor((account.expiresAt - Date.now()) / 1000));
    if (account.token !== readSessionCookie(c)) await detachBrowserPush(c);
    writeSessionCookie(c, account.token, maxAge);
    alixWriteAccounts(c, stored);
    return c.json({ ok: true, user: { id: account.userId, username: account.username, fullName: account.fullName } });
  }
  return c.json({ ok: false, error: "That account is no longer signed in." }, 404);
});

alixAccountsRouter.post("/remove", async (c) => {
  var body = await c.req.json().catch(function () { return {}; });
  var userId = String(body.userId || "");
  if (!userId) return c.json({ ok: false, error: "Choose an account." }, 400);
  var current = readSessionCookie(c);
  var stored = alixReadAccounts(c);
  var removed = stored.filter(function (entry) { return entry.u === userId; });
  var kept = stored.filter(function (entry) { return entry.u !== userId; });
  for (var i = 0; i < removed.length; i++) {
    var hash = await sha256Hex(removed[i].t);
    await c.env.DB.prepare("UPDATE sessions SET revoked_at = ? WHERE token_hash = ?").bind(Date.now(), hash).run();
  }
  alixWriteAccounts(c, kept);
  var wasActive = removed.some(function (entry) { return entry.t === current; });
  if (!wasActive) return c.json({ ok: true, active: true });
  // Removing the open account: fall back to the next signed-in one, if any.
  for (var j = 0; j < kept.length; j++) {
    var next = await alixSessionAccount(c, kept[j].t);
    if (!next) continue;
    var maxAge = Math.max(60, Math.floor((next.expiresAt - Date.now()) / 1000));
    writeSessionCookie(c, next.token, maxAge);
    return c.json({ ok: true, active: false, next: { id: next.userId, username: next.username } });
  }
  clearSessionCookie(c);
  return c.json({ ok: true, active: false, next: null });
});

// ---- ALIX Circles router (2026-12-20) ---------------------------------------
// The Circles UI (alix-features layer) calls these routes; D1 already has the
// circle_groups, circle_members and circle_invitations tables and posts.circle_id.
var circlesRouter = new Hono3();

async function circleMeta(c, circleId, lastReadAt) {
  var m = await c.env.DB.prepare("SELECT count(*) AS n FROM circle_members WHERE circle_id = ?").bind(circleId).first();
  var a = await c.env.DB.prepare("SELECT max(created_at) AS t FROM posts WHERE NOT EXISTS(SELECT 1 FROM moderation_cases mc WHERE mc.kind='post' AND mc.target_id=posts.id AND mc.state IN ('UNDER_REVIEW','REMOVED')) AND circle_id = ? AND deleted_at IS NULL").bind(circleId).first();
  var unread = 0;
  if (lastReadAt !== undefined && lastReadAt !== null) {
    var q = await c.env.DB.prepare("SELECT count(*) AS n FROM posts WHERE NOT EXISTS(SELECT 1 FROM moderation_cases mc WHERE mc.kind='post' AND mc.target_id=posts.id AND mc.state IN ('UNDER_REVIEW','REMOVED')) AND circle_id = ? AND deleted_at IS NULL AND created_at > ?").bind(circleId, Number(lastReadAt) || 0).first();
    unread = Number(q ? q.n : 0);
  }
  return {
    memberCount: Number(m ? m.n : 0),
    unreadCount: unread,
    lastActivityAt: a && a.t ? new Date(Number(a.t)).toISOString() : null
  };
}

async function circleMemberRow(c, circleId, userId) {
  return await c.env.DB.prepare("SELECT role,last_read_at,muted,owner_posts,discussion FROM circle_members cm JOIN circle_groups g ON g.id=cm.circle_id WHERE cm.circle_id=? AND cm.user_id=? AND g.deleted_at IS NULL").bind(circleId, userId).first();
}

async function requireCirclePublisher(c,id,uid){
  const me=await circleMemberRow(c,id,uid);
  if(!me) throw notFound("Circle unavailable");
  if(me.owner_posts && me.role!=="owner") throw forbidden("Only the circle owner can publish");
  return me;
}
async function circlePublic(c, row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description || "",
    avatarUrl: row.avatar_media_id ? mediaUrl(row.avatar_media_id) : null
  };
}

async function validateCircleMedia(c, userId, ids, imageOnly = false) {
  if (!ids.length) return;
  if (ids.some(id => typeof id !== "string" || !/^[0-9A-Z]{26}$/.test(id)) || new Set(ids).size !== ids.length) {
    throw badRequest("Choose valid uploads");
  }
  const rows = await db(c).select({ kind: media.kind }).from(media).where(and(
    inArray(media.id, ids), eq(media.ownerId, userId), eq(media.status, "ready"), eq(media.purpose, "post")
  ));
  if (rows.length !== ids.length || (imageOnly && rows.some(row => row.kind !== "image"))) {
    throw badRequest(imageOnly ? "Choose an image you uploaded for this circle" : "Choose photos or videos you uploaded");
  }
}
async function circlePostMedia(c, postIds) {
  var map = {};
  if (!postIds.length) return map;
  var marks = postIds.map(function () { return "?"; }).join(",");
  var rows = await c.env.DB.prepare(
    "SELECT pm.post_id AS post_id, m.id AS id, m.kind AS kind, m.width AS width, m.height AS height, m.duration_ms AS duration_ms, m.thumb_key AS thumb_key FROM post_media pm JOIN media m ON m.id = pm.media_id WHERE m.status = 'ready' AND pm.post_id IN (" + marks + ") ORDER BY pm.position ASC"
  ).bind(...postIds).all();
  (rows.results || []).forEach(function (r) {
    (map[r.post_id] = map[r.post_id] || []).push({
      id: r.id, kind: r.kind, url: mediaUrl(r.id), thumbUrl: r.thumb_key ? thumbUrl(r.id) : null,
      width: r.width || null, height: r.height || null, durationMs: r.duration_ms || 0
    });
  });
  return map;
}

circlesRouter.use("*",async(c,next)=>{await next();c.header("Cache-Control","private, no-store");});
circlesRouter.patch("/:id",requireAuth,groupWrite,async c=>{
  const id=c.req.param("id"), uid=currentUser(c).id, input=await jsonBody(c);
  const me=await circleMemberRow(c,id,uid);
  if(!me) throw notFound("Circle unavailable");
  const name=String(input.name||"").trim().slice(0,60);
  const description=String(input.description||"").trim().slice(0,300);
  if(me.role!=="owner") throw forbidden("Only the owner can edit circle settings");
  if(!name) throw badRequest("Give your circle a name");
  await c.env.DB.prepare("UPDATE circle_groups SET name=?,description=?,hide_members=?,owner_posts=?,discussion=?,updated_at=? WHERE id=? AND owner_id=?")
    .bind(name,description,Number(input.hideMembers===true),Number(input.ownerPosts===true),Number(input.discussion!==false),Date.now(),id,uid).run();
  emitCommunity(c,"circle",id,"Updated circle information");
  return c.json({ok:true});
});
circlesRouter.post("/:id/preferences",requireAuth,groupWrite,async c=>{
  const id=c.req.param("id"), uid=currentUser(c).id, input=await jsonBody(c);
  if(!await circleMemberRow(c,id,uid)) throw notFound("Circle unavailable");
  await c.env.DB.prepare("UPDATE circle_members SET muted=COALESCE(?,muted),sort_order=COALESCE(?,sort_order) WHERE circle_id=? AND user_id=?")
    .bind(typeof input.muted==="boolean"?Number(input.muted):null,input.first?-Date.now():null,id,uid).run();
  return c.json({ok:true});
});
async function circleNotice(c,uid,text){
  await notify(c,{userId:uid,actorId:currentUser(c).id,type:"circle",entityType:"circles",preview:text});
}
circlesRouter.get("/", requireAuth, async (c) => {
  var user = currentUser(c);
  const rows=await c.env.DB.prepare(`SELECT g.*,m.role,m.muted,
    (SELECT count(*) FROM circle_members WHERE circle_id=g.id) AS members,
    (SELECT max(created_at) FROM posts WHERE NOT EXISTS(SELECT 1 FROM moderation_cases mc WHERE mc.kind='post' AND mc.target_id=posts.id AND mc.state IN ('UNDER_REVIEW','REMOVED')) AND circle_id=g.id AND deleted_at IS NULL) AS latest,
    (SELECT count(*) FROM posts WHERE NOT EXISTS(SELECT 1 FROM moderation_cases mc WHERE mc.kind='post' AND mc.target_id=posts.id AND mc.state IN ('UNDER_REVIEW','REMOVED')) AND circle_id=g.id AND deleted_at IS NULL AND created_at>m.last_read_at) AS unread
    FROM circle_groups g JOIN circle_members m ON m.circle_id=g.id WHERE m.user_id=? AND g.deleted_at IS NULL
    ORDER BY m.sort_order,g.updated_at DESC`).bind(user.id).all();
  const items=rows.results.map(r=>({
    id:r.id,name:r.name,isVerified:!!r.is_verified,description:r.description,avatarUrl:r.avatar_media_id?mediaUrl(r.avatar_media_id):null,
    memberCount:r.members,unreadCount:r.unread,lastActivityAt:r.latest?new Date(r.latest).toISOString():null,
    canPost:!r.owner_posts || r.role==="owner",muted:!!r.muted
  }));
  var invRows = await c.env.DB.prepare(
    "SELECT i.id AS invite_id, g.id AS circle_id, g.name AS name, g.is_verified AS is_verified, g.description AS description, g.avatar_media_id AS avatar_media_id, (SELECT count(*) FROM circle_members WHERE circle_id=g.id) AS members, u.username AS invited_by_username FROM circle_invitations i JOIN circle_groups g ON g.id = i.circle_id AND g.deleted_at IS NULL JOIN users u ON u.id = i.inviter_id WHERE i.invitee_id = ? AND i.status = 'pending' ORDER BY i.created_at DESC"
  ).bind(user.id).all();
  var invitations = [];
  for (var j = 0; j < (invRows.results || []).length; j++) {
    var inv = invRows.results[j];

    invitations.push({
      id: inv.invite_id,
      circle: { id: inv.circle_id, name: inv.name, isVerified: !!inv.is_verified, description: inv.description || "", avatarUrl: inv.avatar_media_id ? mediaUrl(inv.avatar_media_id) : null, memberCount: inv.members },
      invitedBy: { username: inv.invited_by_username }
    });
  }
  return c.json({ items: items, invitations: invitations });
});

circlesRouter.post("/", requireAuth, groupWrite, async (c) => {
  var user = currentUser(c);
  var body = {};
  try { body = await jsonBody(c); } catch (e) { body = {}; }
  var name = String(body.name || "").trim().slice(0, 60);
  var description = String(body.description || "").trim().slice(0, 300);
  var avatarMediaId = body.avatarMediaId ? String(body.avatarMediaId) : null;
  if (!name) throw badRequest("Give the circle a name");
  const invitees=[...new Set((Array.isArray(body.invitees)?body.invitees:[]).map(v=>String(v).trim().toLowerCase().replace(/^@/,"")).filter(Boolean))];
  if(invitees.length>30) throw badRequest("Invite up to 30 people at once");
  const targets=invitees.length?(await c.env.DB.prepare("SELECT id FROM users WHERE lower(username) IN ("+invitees.map(()=>"?")+") AND id<>?").bind(...invitees,user.id).all()).results:[];
  if(targets.length!==invitees.length) throw badRequest("Check the usernames and leave out your own");
  if(targets.length) await checkGroupUsers(c.env.DB,targets.map(t=>t.id),user.id);
  if (avatarMediaId) await validateCircleMedia(c, user.id, [avatarMediaId], true);
  var nowMs = Date.now();
  var id2 = nextId();
  await c.env.DB.batch([
    c.env.DB.prepare("INSERT INTO circle_groups (id, owner_id, name, description, avatar_media_id, member_count, created_at, updated_at,hide_members,owner_posts,discussion) VALUES (?, ?, ?, ?, ?, 1, ?, ?,?,?,?)").bind(id2,user.id,name,description,avatarMediaId,nowMs,nowMs,Number(body.hideMembers===true),Number(body.ownerPosts===true),Number(body.discussion!==false)),
    ...targets.map(t=>c.env.DB.prepare("INSERT INTO circle_invitations(id,circle_id,inviter_id,invitee_id,status,created_at) VALUES(?,?,?,?,'pending',?)").bind(nextId(),id2,user.id,t.id,nowMs)),
    c.env.DB.prepare("INSERT INTO circle_members (circle_id, user_id, role, joined_at, last_read_at) VALUES (?, ?, 'owner', ?, ?)").bind(id2, user.id, nowMs, nowMs)
  ]);
  for(const target of targets) c.executionCtx.waitUntil(circleNotice(c,target.id,"Invited you to "+name));
  return c.json({ circle: { id: id2, name: name, description: description, avatarUrl: avatarMediaId ? mediaUrl(avatarMediaId) : null, memberCount: 1, role: "owner", isAdmin: true } }, 201);
});

circlesRouter.post("/invitations/:id/:action", requireAuth, async (c) => {
  var user = currentUser(c);
  var inviteId = c.req.param("id");
  var action = c.req.param("action");
  if (action !== "accept" && action !== "decline") throw badRequest("Unknown action");
  var inv = await c.env.DB.prepare("SELECT id, circle_id, status FROM circle_invitations WHERE id = ? AND invitee_id = ?").bind(inviteId, user.id).first();
  if (!inv) throw notFound("Invitation not found");
  if (inv.status !== "pending") throw badRequest("This invitation was already answered");
  var nowMs = Date.now();
  if (action === "accept") {
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE circle_invitations SET status = 'accepted', responded_at = ? WHERE id = ?").bind(nowMs, inviteId),
      c.env.DB.prepare("INSERT OR IGNORE INTO circle_members (circle_id, user_id, role, joined_at, last_read_at) VALUES (?, ?, 'member', ?, ?)").bind(inv.circle_id, user.id, nowMs, nowMs),
      c.env.DB.prepare("UPDATE circle_groups SET updated_at = ? WHERE id = ?").bind(nowMs, inv.circle_id)
    ]);
    const owner=await c.env.DB.prepare("SELECT owner_id FROM circle_groups WHERE id=?").bind(inv.circle_id).first();
    emitCommunity(c,"circle",inv.circle_id,"Joined your circle",{managers:[owner.owner_id]});
    return c.json({ ok: true, joined: true });
  }
  await c.env.DB.prepare("UPDATE circle_invitations SET status = 'declined', responded_at = ? WHERE id = ?").bind(nowMs, inviteId).run();
  return c.json({ ok: true, joined: false });
});

circlesRouter.get("/:id", requireAuth, async (c) => {
  var user = currentUser(c);
  var id2 = c.req.param("id");
  var me = await circleMemberRow(c, id2, user.id);
  if (!me) throw notFound("Circle unavailable");
  var row = await c.env.DB.prepare("SELECT * FROM circle_groups WHERE id = ? AND deleted_at IS NULL").bind(id2).first();
  if (!row) throw notFound("Circle unavailable");
  var mrows = await c.env.DB.prepare(
    "SELECT u.id AS id, u.username AS username, u.full_name AS full_name, p.avatar_media_id AS avatar_media_id, cm.role AS role FROM circle_members cm JOIN users u ON u.id = cm.user_id LEFT JOIN user_profiles p ON p.user_id = u.id WHERE cm.circle_id = ? ORDER BY CASE cm.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, cm.joined_at ASC"
  ).bind(id2).all();
  var members = (mrows.results || []).map(function (m) {
    return { id: m.id, username: m.username, fullName: m.full_name || m.username, avatarUrl: m.avatar_media_id ? mediaUrl(m.avatar_media_id) + "?variant=avatar" : null, role: m.role };
  });
  var isAdmin = me.role === "owner" || me.role === "admin";
  var pendingInvites = [];
  if (isAdmin) {
    var prows = await c.env.DB.prepare(
      "SELECT i.id AS id, u.username AS username, u.full_name AS full_name FROM circle_invitations i JOIN users u ON u.id = i.invitee_id WHERE i.circle_id = ? AND i.status = 'pending' ORDER BY i.created_at DESC"
    ).bind(id2).all();
    pendingInvites = (prows.results || []).map(function (p) { return { id: p.id, username: p.username, fullName: p.full_name || p.username }; });
  }
  var meta = await circleMeta(c, id2, null);
  return c.json({
    circle: {
      id: row.id, name: row.name, isVerified:!!row.is_verified, description: row.description || "",
      avatarUrl: row.avatar_media_id ? mediaUrl(row.avatar_media_id) : null,
      memberCount: meta.memberCount, lastActivityAt: meta.lastActivityAt,
      role: me.role, isAdmin, members: row.hide_members && !isAdmin ? [] : members, pendingInvites,
      hideMembers:!!row.hide_members,ownerPosts:!!row.owner_posts,discussion:!!row.discussion,muted:!!me.muted,
      canPost:!row.owner_posts || me.role==="owner"
    }
  });
});

circlesRouter.patch("/:id/photo", requireAuth, rateLimit({ bucket: "circle-photo", limit: 12, windowMs: 60000 }), async (c) => {
  const user = currentUser(c);
  const circleId = c.req.param("id");
  const membership = await circleMemberRow(c, circleId, user.id);
  if (!membership) throw notFound("Circle unavailable");
  if (!["owner", "admin"].includes(membership.role)) throw forbidden("Only circle admins can change the photo");
  const input = await jsonBody(c);
  if (typeof input?.avatarMediaId !== "string") throw badRequest("Choose a circle photo");
  await validateCircleMedia(c, user.id, [input.avatarMediaId], true);
  const row = await c.env.DB.prepare("UPDATE circle_groups SET avatar_media_id = ? WHERE id = ? AND deleted_at IS NULL RETURNING id")
    .bind(input.avatarMediaId, circleId).first();
  if (!row) throw notFound("Circle unavailable");
  emitCommunity(c,"circle",circleId,"Updated circle photo");
  return c.json({ avatarUrl: mediaUrl(input.avatarMediaId) });
});

circlesRouter.get("/:id/posts", requireAuth, async (c) => {
  var user = currentUser(c);
  var id2 = c.req.param("id");
  if (!(await circleMemberRow(c, id2, user.id))) throw notFound("Circle unavailable");
  const cursor=decodeCursor(c.req.query("cursor"));
  var rows = await c.env.DB.prepare(
    "SELECT p.id AS id, p.caption AS caption, p.public_circle_id AS public_circle_id, p.created_at AS created_at, u.id AS author_id, u.username AS username, u.full_name AS full_name, u.is_verified AS is_verified, u.verification_color AS verification_color, pr.avatar_media_id AS avatar_media_id FROM posts p JOIN users u ON u.id = p.user_id LEFT JOIN user_profiles pr ON pr.user_id = u.id WHERE (p.circle_id = ?1 OR p.public_circle_id = ?1) AND p.deleted_at IS NULL AND NOT EXISTS(SELECT 1 FROM moderation_cases mc WHERE mc.kind='post' AND mc.target_id=p.id AND mc.state IN ('UNDER_REVIEW','REMOVED')) AND p.is_archived = 0 AND (p.created_at,p.id)<(?2,?3) ORDER BY p.created_at DESC, p.id DESC LIMIT 31"
  ).bind(id2,cursor?.createdAt??Number.MAX_SAFE_INTEGER,cursor?.id??"").all();
  var list = rows.results.slice(0,30);
  var mediaMap = await circlePostMedia(c, list.map(function (r) { return r.id; }));
  var items = list.map(function (r) {
    return {
      id: r.id, caption: r.caption || "", isPublic:!!r.public_circle_id,
      createdAt: new Date(Number(r.created_at)).toISOString(),
      author: { id: r.author_id, username: r.username, fullName: r.full_name || r.username, avatarUrl: r.avatar_media_id ? mediaUrl(r.avatar_media_id) + "?variant=avatar" : null, isVerified: !!r.is_verified, badgeColor: r.verification_color || "blue" },
      media: mediaMap[r.id] || []
    };
  });
  return c.json({items,nextCursor:rows.results.length>30?encodeCursor(list.at(-1).created_at,list.at(-1).id):null});
});

circlesRouter.post("/:id/posts", requireAuth, groupWrite, async (c) => {
  var user = currentUser(c);
  var id2 = c.req.param("id");
  await requireCirclePublisher(c,id2,user.id);
  var body = {};
  try { body = await jsonBody(c); } catch (e) { body = {}; }
  if (body.audience !== undefined && !["public","circle"].includes(body.audience)) throw badRequest("Choose a valid audience");
  const isPublic = body.audience === "public";
  if (isPublic && user.isPrivate) throw forbidden("Public Circle posts require a public profile");
  var caption = String(body.caption || "").trim().slice(0, 2200);
  if(body.mediaIds?.length>10) throw badRequest("Choose up to 10 uploads");
  var mediaIds = Array.isArray(body.mediaIds) ? body.mediaIds : [];
  var mediaAlt = parseOrThrow(external_exports.array(external_exports.string().trim().max(240).nullable()).max(10), body.mediaAlt ?? []);
  await validateCircleMedia(c, user.id, mediaIds);
  if (isPublic && mediaIds.length) {
    const slots=mediaIds.map(()=>"?").join(",");
    const used=await c.env.DB.prepare(`SELECT 1 FROM post_media WHERE media_id IN (${slots}) UNION ALL
      SELECT 1 FROM circle_groups WHERE avatar_media_id IN (${slots}) LIMIT 1`).bind(...mediaIds,...mediaIds).first();
    if (used) throw badRequest("Upload fresh media for a public post");
  }
  if (!caption && !mediaIds.length) throw badRequest("Write something or add a photo");
  var nowMs = Date.now();
  var postId = nextId();
  var stmts = [c.env.DB.prepare("INSERT INTO posts (id, user_id, caption, circle_id, public_circle_id, created_at, updated_at, visibility) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(postId, user.id, caption, isPublic ? null : id2, isPublic ? id2 : null, nowMs, nowMs, isPublic ? "public" : "private")];
  mediaIds.forEach(function (mid, idx) {
    stmts.push(c.env.DB.prepare("INSERT INTO post_media (id, post_id, media_id, position, alt_text) VALUES (?, ?, ?, ?, ?)").bind(nextId(), postId, mid, idx, mediaAlt[idx] || null));
  });
  stmts.push(c.env.DB.prepare("UPDATE circle_groups SET updated_at = ? WHERE id = ?").bind(nowMs, id2));
  await c.env.DB.batch(stmts);
  emitCommunity(c,"circle",id2,"Shared a new post");
  return c.json({ post: await getPost(c, postId, user.id) }, 201);
});

circlesRouter.post("/:id/read", requireAuth, async (c) => {
  var user = currentUser(c);
  var id2 = c.req.param("id");
  await c.env.DB.prepare("UPDATE circle_members SET last_read_at = ? WHERE circle_id = ? AND user_id = ?").bind(Date.now(), id2, user.id).run();
  return c.json({ ok: true });
});

circlesRouter.post("/:id/invite", requireAuth, groupWrite, async (c) => {
  var user = currentUser(c);
  var id2 = c.req.param("id");
  var me = await circleMemberRow(c, id2, user.id);
  if (!me) throw notFound("Circle unavailable");
  if (me.role !== "owner" && me.role !== "admin") throw forbidden("Only circle admins can invite people");
  var body = {};
  try { body = await jsonBody(c); } catch (e) { body = {}; }
  var username = String(body.username || "").trim().replace(/^@/, "").toLowerCase();
  if (!username) throw badRequest("Enter a username");
  var target = await c.env.DB.prepare("SELECT id, username, full_name FROM users WHERE lower(username) = ?").bind(username).first();
  if (!target) throw notFound("No ALIX user with that username");
  if (target.id === user.id) throw badRequest("You are already in this circle");
  await checkGroupUsers(c.env.DB,[target.id],user.id);
  var existing = await c.env.DB.prepare("SELECT 1 AS x FROM circle_members WHERE circle_id = ? AND user_id = ?").bind(id2, target.id).first();
  if (existing) throw badRequest("They are already a member");
  var pending = await c.env.DB.prepare("SELECT id FROM circle_invitations WHERE circle_id = ? AND invitee_id = ? AND status = 'pending'").bind(id2, target.id).first();
  if (pending) return c.json({ ok: true, invitation: { id: pending.id, username: target.username, fullName: target.full_name || target.username } });
  var invId = nextId();
  await c.env.DB.prepare("INSERT INTO circle_invitations (id, circle_id, inviter_id, invitee_id, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)").bind(invId, id2, user.id, target.id, Date.now()).run();
  await circleNotice(c,target.id,"Invited you to a circle");
  return c.json({ ok: true, invitation: { id: invId, username: target.username, fullName: target.full_name || target.username } });
});

circlesRouter.delete("/:id/members/:memberId", requireAuth, async (c) => {
  var user = currentUser(c);
  var id2 = c.req.param("id");
  var memberId = c.req.param("memberId");
  var me = await circleMemberRow(c, id2, user.id);
  if (!me) throw notFound("Circle unavailable");
  if (me.role !== "owner" && me.role !== "admin") throw forbidden("Only circle admins can remove members");
  var targetRole = await circleMemberRow(c, id2, memberId);
  if (!targetRole) throw notFound("Member not found");
  if (targetRole.role === "owner") throw badRequest("The circle owner cannot be removed");
  await c.env.DB.prepare("DELETE FROM circle_members WHERE circle_id = ? AND user_id = ?").bind(id2, memberId).run();
  if(!targetRole.muted) await circleNotice(c,memberId,"Removed you from a circle");
  await alixPublish(c.env,[memberId],{type:"circle",circleId:id2,removed:true});
  emitCommunity(c,"circle",id2,"Circle membership changed",{managers:[]});
  await c.env.DB.prepare("UPDATE circle_groups SET updated_at = ? WHERE id = ?").bind(Date.now(), id2).run();
  return c.json({ ok: true });
});

circlesRouter.post("/:id/leave", requireAuth, async (c) => {
  var user = currentUser(c);
  var id2 = c.req.param("id");
  var me = await circleMemberRow(c, id2, user.id);
  if (!me) throw notFound("Circle unavailable");
  if (me.role === "owner") {
    var another = await c.env.DB.prepare("SELECT user_id FROM circle_members WHERE circle_id = ? AND user_id <> ? ORDER BY joined_at ASC LIMIT 1").bind(id2, user.id).first();
    if (!another) {
      const now=Date.now();
      await c.env.DB.batch([
        c.env.DB.prepare("UPDATE circle_groups SET deleted_at = ? WHERE id = ?").bind(now,id2),
        c.env.DB.prepare("DELETE FROM circle_members WHERE circle_id = ?").bind(id2),
        c.env.DB.prepare("UPDATE posts SET deleted_at = ? WHERE public_circle_id = ? AND deleted_at IS NULL").bind(now,id2)
      ]);
      return c.json({ ok: true, deleted: true });
    }
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE circle_members SET role = 'owner' WHERE circle_id = ? AND user_id = ?").bind(id2, another.user_id),
      c.env.DB.prepare("UPDATE circle_groups SET owner_id = ?, updated_at = ? WHERE id = ?").bind(another.user_id, Date.now(), id2),
      c.env.DB.prepare("DELETE FROM circle_members WHERE circle_id = ? AND user_id = ?").bind(id2, user.id)
    ]);
    emitCommunity(c,"circle",id2,"Circle ownership changed",{managers:[another.user_id]});
    return c.json({ ok: true });
  }
  await c.env.DB.prepare("DELETE FROM circle_members WHERE circle_id = ? AND user_id = ?").bind(id2, user.id).run();
  emitCommunity(c,"circle",id2,"Circle membership changed",{managers:[]});
  await c.env.DB.prepare("UPDATE circle_groups SET updated_at = ? WHERE id = ?").bind(Date.now(), id2).run();
  return c.json({ ok: true });
});

circlesRouter.delete("/:id", requireAuth, async (c) => {
  var user = currentUser(c);
  var id2 = c.req.param("id");
  var me = await circleMemberRow(c, id2, user.id);
  if (!me) throw notFound("Circle unavailable");
  if (me.role !== "owner") throw forbidden("Only the circle owner can delete it");
  const recipients = await c.env.DB.prepare("SELECT user_id FROM circle_members WHERE circle_id=?").bind(id2).all();
  var nowMs = Date.now();
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE circle_groups SET deleted_at = ?, updated_at = ? WHERE id = ?").bind(nowMs, nowMs, id2),
    c.env.DB.prepare("DELETE FROM circle_members WHERE circle_id = ?").bind(id2),
    c.env.DB.prepare("DELETE FROM circle_invitations WHERE circle_id = ?").bind(id2),
    c.env.DB.prepare("UPDATE posts SET deleted_at = ? WHERE public_circle_id = ? AND deleted_at IS NULL").bind(nowMs,id2)
  ]);
  await alixPublish(c.env,recipients.results.map(row=>row.user_id),{type:"circle",circleId:id2,removed:true});
  return c.json({ ok: true });
});

app.route("/api/circles", circlesRouter);

app.route("/api/auth/accounts", alixAccountsRouter);

// <<< alix accounts router <<<

registerSupport(app, { requireAuth, currentUser, isAdminUser, rateLimit, nextId, badRequest, forbidden, notFound, conflict, uploadUnavailable: message => new AppError(503, "upload_unavailable", message), notify, audit, queueEmail });
app.onError(onApiError);
app.notFound(notFoundHandler2);
async function expireRingingCalls(env) {
  const { results } = await env.DB.prepare(
    "SELECT id FROM calls WHERE status='ringing' AND created_at < ? ORDER BY created_at LIMIT 60"
  ).bind(Date.now() - ALIX_RING_TIMEOUT_MS).all();
  for (let offset = 0; offset < results.length; offset += 6) {
    await Promise.all(results.slice(offset, offset + 6).map(({ id }) => alixEndCall(env, id, null, "timeout")));
  }
}
async function deliverSystemBrowserPush(env) {
  const now = Date.now();
  await env.DB.prepare(`DELETE FROM web_push_announcement_outbox
    WHERE NOT EXISTS (SELECT 1 FROM notifications n WHERE n.id = notification_id
      AND n.read_at IS NULL AND n.cleared_at IS NULL)`).run();
  const candidates = await env.DB.prepare(`SELECT notification_id FROM web_push_announcement_outbox
    WHERE next_attempt <= ? AND lease_until <= ? ORDER BY created_at LIMIT 30`).bind(now, now).all();
  for (let offset = 0; offset < (candidates.results || []).length; offset += 5) {
    await Promise.all(candidates.results.slice(offset, offset + 5).map(async candidate => {
      const row = await env.DB.prepare(`UPDATE web_push_announcement_outbox SET lease_until = ?
        WHERE notification_id = ? AND lease_until <= ? RETURNING notification_id,user_id,attempts`)
        .bind(now + 120000, candidate.notification_id, now).first();
      if (!row) return;
      let result;
      try {
        result = await sendWebPush(env, [row.user_id], {kind:"notification", id:row.notification_id, category:"system"});
      } catch { result = {retry:true}; }
      if (!result.retry) {
        await env.DB.prepare("DELETE FROM web_push_announcement_outbox WHERE notification_id=?").bind(row.notification_id).run();
      } else {
        const delay = Math.min(3600000, 30000 * Math.pow(2, Math.min(row.attempts, 7)));
        await env.DB.prepare(`UPDATE web_push_announcement_outbox SET attempts=attempts+1,next_attempt=?,lease_until=0
          WHERE notification_id=?`).bind(Date.now()+delay,row.notification_id).run();
      }
    }));
  }
}
var index_default = {
  fetch(request, env, ctx) { return app.fetch(request, env, ctx); },
  scheduled(_controller, env, ctx) {
    ctx.waitUntil(Promise.all([expireRingingCalls(env), deliverSystemBrowserPush(env)]));
  }
};
export {
  MessengerRoom,
  PresenceHub,
  RateLimiter,
  index_default as default
};
//# sourceMappingURL=index.js.map
