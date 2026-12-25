(() => {
      const SP = window.StudyPlan;
      const SB = window.SiteBackup;
      let portalToastTimer = null;

      function showPortalToast(msg) {
        const el = document.getElementById("portalToast");
        if (!el) return;
        el.textContent = msg;
        el.classList.remove("hidden");
        clearTimeout(portalToastTimer);
        portalToastTimer = setTimeout(function () { el.classList.add("hidden"); }, 2600);
      }

      function renderPlanWidget() {
        const box = document.getElementById("planWidget");
        if (!box || !SP) return;
        const store = SP.load();
        const active = SP.getActive(store);

        if (!active) {
          box.classList.add("is-empty");
          box.innerHTML =
            '<div class="pw-empty">' +
              '<div class="pw-empty-text">📅 导入学习计划（.md / .txt / .json，可拖到这里）' +
                '<span>自动识别日期与时段，支持首页直接勾选进度</span>' +
              '</div>' +
              '<div class="pw-actions">' +
                '<button type="button" class="pw-btn pw-btn-primary" id="pwImportBtn">📥 导入计划</button>' +
                '<a class="pw-btn" href="./plan/index.html">打开计划页 →</a>' +
              '</div>' +
            '</div>';
          return;
        }

        box.classList.remove("is-empty");
        const now = new Date();
        const parsed = SP.parsePlan(active.source, now);
        const total = SP.countTasks(parsed.tasks, active);
        const cur = SP.findCurrent(parsed, active, now);

        let slotText = "今日无安排时段";
        let todoTasks = [];
        if (cur) {
          const prefix = cur.kind === "now" ? "▶ 现在：" : "⏭ 下一段：";
          const dLabel = cur.sub.date ? cur.sub.date.dashLabel + " " : "";
          const tLabel = cur.sub.time ? cur.sub.time.label + " " : "";
          // 去掉标题里已经重复的时间前缀，让单行更利落
          const cleanTitle = cur.sub.title.replace(/^\d+[.、]\s*/, "").replace(/^\d{1,2}:\d{2}\s*[–—\-~～至到]\s*\d{1,2}:\d{2}[^｜|]*[｜|]\s*/, "");
          slotText = prefix + dLabel + tLabel + cleanTitle;
          todoTasks = SP.getSubTasks(parsed, cur.sectionIdx, cur.subIdx)
            .filter(function (t) { return !SP.isChecked(active, t); })
            .slice(0, 3);
        }

        let taskHtml = "";
        if (cur && todoTasks.length) {
          taskHtml = '<ul class="pw-tasks">' + todoTasks.map(function (t) {
            return '<li><label class="pw-task">' +
              '<input type="checkbox" data-pw-task="' + t.idx + '" />' +
              '<span>' + SP.renderInline(t.text) + '</span>' +
              '</label></li>';
          }).join("") + '</ul>';
        } else if (cur && SP.getSubTasks(parsed, cur.sectionIdx, cur.subIdx).length > 0) {
          taskHtml = '<div class="pw-task-empty">当前时段任务已全部完成 ✅</div>';
        }

        box.innerHTML =
          '<div class="pw-head">' +
            '<div class="pw-title-wrap">' +
              '<span class="pw-title">📅 ' + SP.escHtml(active.title || active.fileName || "学习计划") + '</span>' +
              '<span class="pw-prog">' +
                '<span class="pw-track"><span class="pw-fill" style="width:' + total.pct + '%"></span></span>' +
                '<span>' + total.done + '/' + total.total + '</span>' +
              '</span>' +
            '</div>' +
            '<div class="pw-actions">' +
              '<button type="button" class="pw-btn" id="pwImportBtn">📥 导入</button>' +
              '<a class="pw-btn pw-btn-primary" href="./plan/index.html">查看完整计划 →</a>' +
            '</div>' +
          '</div>' +
          '<div class="pw-slot">' + SP.escHtml(slotText) + '</div>' +
          taskHtml;
      }

      function importPlanFileObj(file) {
        if (!file || !SP) return;
        const reader = new FileReader();
        reader.onerror = function () { showPortalToast("读取计划文件失败"); };
        reader.onload = function () {
          const res = SP.importFile(String(reader.result || ""), file.name || "学习计划.md");
          if (!res.ok) {
            showPortalToast(res.error || "导入失败");
            return;
          }
          renderPlanWidget();
          refreshBackupState();
          showPortalToast(res.duplicate ? "已切换到已有相同计划" : "已导入学习计划");
        };
        reader.readAsText(file, "utf-8");
      }

      const planWidgetEl = document.getElementById("planWidget");
      const planFileInput = document.getElementById("planFileInput");
      if (planWidgetEl && planFileInput) {
        // 小部件内点击导入按钮
        planWidgetEl.addEventListener("click", function (e) {
          if (e.target.closest("#pwImportBtn")) planFileInput.click();
        });
        // 首页直接勾选前 3 条未完成任务并即时持久化
        planWidgetEl.addEventListener("change", function (e) {
          const cb = e.target;
          if (!cb.matches("input[data-pw-task]") || !SP) return;
          const store = SP.load();
          const active = SP.getActive(store);
          if (!active) return;
          const idx = parseInt(cb.getAttribute("data-pw-task"), 10);
          SP.setCheck(store, active.id, idx, cb.checked);
          SP.save(store);
          renderPlanWidget();
          refreshBackupState();
        });
        planFileInput.addEventListener("change", function (e) {
          const file = e.target.files && e.target.files[0];
          e.target.value = "";
          if (file) importPlanFileObj(file);
        });
        // 支持把计划文件直接拖放到首页小部件
        planWidgetEl.addEventListener("dragover", function (e) {
          e.preventDefault();
          planWidgetEl.classList.add("is-dragover");
        });
        planWidgetEl.addEventListener("dragleave", function () {
          planWidgetEl.classList.remove("is-dragover");
        });
        planWidgetEl.addEventListener("drop", function (e) {
          e.preventDefault();
          planWidgetEl.classList.remove("is-dragover");
          const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (file) importPlanFileObj(file);
        });
      }

      // ---------------------- 全站一键备份弹窗与提醒 ----------------------
      function refreshBackupState() {
        if (!SB) return;
        const info = SB.needsBackup();
        const dot = document.getElementById("backupDot");
        const tip = document.getElementById("backupStaleTip");
        if (dot) dot.classList.toggle("hidden", !info.dirty);
        if (tip) tip.classList.toggle("hidden", !info.stale);
      }

      function renderBackupMeta() {
        if (!SB) return;
        const info = SB.needsBackup();
        const ps = SB.persistStatus();
        const psText = ps === true ? "已授权（不易被浏览器自动清理）"
          : ps === false ? "未授权（建议定期导出备份）"
          : "当前浏览器不支持查询";
        const stateText = info.count === 0 ? "暂无需要备份的数据"
          : info.dirty ? "有新进度未备份" : "已是最新备份";
        document.getElementById("backupMetaBox").innerHTML =
          "<div><strong>数据项：</strong>" + info.count + " 项（" + stateText + "）</div>" +
          "<div><strong>上次备份：</strong>" + (SP ? SP.escHtml(SB.formatTime(info.lastAt)) : SB.formatTime(info.lastAt)) + "</div>" +
          "<div><strong>持久存储：</strong>" + psText + "</div>";
        document.getElementById("backupFileWarn").classList.toggle("hidden", location.protocol !== "file:");
      }

      const backupDlg = document.getElementById("backupDialog");
      const backupBtn = document.getElementById("backupBtn");
      if (backupDlg && backupBtn) {
        // 清空 returnValue，避免 Esc 残留旧值
        backupDlg.addEventListener("close", function () { backupDlg.returnValue = ""; });
        // 不支持 closedby 时补充点击遮罩关闭兼容
        if (!("closedBy" in HTMLDialogElement.prototype)) {
          let pressedOut = false;
          const isOut = function (e) {
            const r = backupDlg.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          };
          backupDlg.addEventListener("pointerdown", function (e) { pressedOut = isOut(e); });
          backupDlg.addEventListener("pointerup", function (e) {
            if (pressedOut && isOut(e)) backupDlg.close();
            pressedOut = false;
          });
        }
        backupBtn.addEventListener("click", function () {
          renderBackupMeta();
          backupDlg.showModal();
        });
        document.getElementById("btnCloseBackupDlg").addEventListener("click", function () { backupDlg.close(); });
        document.getElementById("btnExportAllBackup").addEventListener("click", function () {
          if (!SB) return;
          const res = SB.exportAll();
          renderBackupMeta();
          refreshBackupState();
          showPortalToast("已导出全站备份（" + res.count + " 项数据）");
        });
        document.getElementById("btnImportAllBackup").addEventListener("click", function () {
          document.getElementById("backupImportFile").click();
        });
        document.getElementById("backupImportFile").addEventListener("change", function (e) {
          const file = e.target.files && e.target.files[0];
          e.target.value = "";
          if (!file || !SB) return;
          SB.importAll(file).then(function (res) {
            if (res && !res.ok && !res.cancelled) {
              showPortalToast(res.error || "恢复失败");
            }
          });
        });
      }

      // 页面加载后静默申请持久存储权限
      if (SB) {
        SB.requestPersist().then(function () { refreshBackupState(); });
      }
      function sync() { renderPlanWidget(); refreshBackupState(); }
      window.addEventListener('storage', sync);
      window.addEventListener('pageshow', sync);
      sync();
      setInterval(() => { if (!document.hidden && !planWidgetEl.contains(document.activeElement)) renderPlanWidget(); }, 60000);
})();
