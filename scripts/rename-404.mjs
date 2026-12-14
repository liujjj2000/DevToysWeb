// 跨平台重命名 404 页面：build/client/404/index.html -> build/client/404.html
// Firebase Hosting 约定需要 404.html，替代原 build 脚本中的 Unix mv 命令
import { renameSync } from "node:fs";

const source = "build/client/404/index.html";
const target = "build/client/404.html";

renameSync(source, target);
console.log(`Renamed ${source} -> ${target}`);