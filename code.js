let appData = {
  companyName: "NexusCorp IAM Portal",
  employee: { id: "EMP-1042" },
  manager: { account: "vikram_admin@nexuscorp" },
  activityLogs: [
    "[09:15] Vikram logged in from Exec Lounge Wi-Fi",
    "[09:30] Reassigned \"Q4 Auth Migration\" -> Arun (EMP-1042)",
    "[10:45] Marked status: \"In Break / Tea Time\"",
    "[14:10] Presented Arun's code to VP as own work",
    "[15:50] HR Update: Added Arun (EMP-1042) to Layoff List",
    "[15:52] NOTE: Manager left IAM admin session unlocked!"
  ],
  simulationDates: [
    "2026-12-28",
    "2027-01-04",
    "2027-01-10",
    "2027-01-14",
    "2027-01-15"
  ],
  targets: [
    { value: "vikram_admin_auth", label: "vikram_admin@nexuscorp (Manager Auth DB)" },
    { value: "payroll_server", label: "prod_payroll_cluster (All Department Data)" }
  ],
  defenses: [
    "Least-Privilege Access",
    "Mandatory Code Reviews",
    "Instant Credential Revocation",
    "Immutable Backups"
  ]
};

async function initApp() {
  try {
    const res = await fetch("./data.json");
    if (res.ok) {
      appData = await res.json();
    }
  } catch (err) {
    console.warn("Using fallback data (open via GitHub Pages or local server for data.json).");
  }

  document.getElementById("companyTitle").textContent = appData.companyName;

  const logEl = document.getElementById("activityLog");
  logEl.innerHTML = appData.activityLogs
    .map(line => {
      if (line.includes("Layoff")) return `<span class="err">${line}</span>`;
      if (line.includes("unlocked")) return `<span class="warn">${line}</span>`;
      return line;
    })
    .join("\n");

  const targetSelect = document.getElementById("targetSelect");
  targetSelect.innerHTML = appData.targets
    .map(t => `<option value="${t.value}">${t.label}</option>`)
    .join("");

  document.getElementById("defenseList").textContent = appData.defenses.join(" • ");
  updateCodePreview();
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen();
  } else {
    document.exitFullscreen();
  }
}

function goToScreen(num) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(`screen-${num}`).classList.add("active");  document.querySelectorAll(".step-pill").forEach((p, idx) => { p.classList.remove("active", "danger"); if (idx + 1 === num) { p.classList.add(num === 4 ? "danger" : "active"); } }); }  function updateCodePreview() { const target = document.getElementById("targetSelect").value; const trigger = document.getElementById("triggerSelect").value; const payload = document.getElementById("payloadSelect").value; const empId = appData.employee.id;  const condLine = trigger === "deadman" ? `if "${empId}" not in hr_db.active_employees():`
    : `if datetime.today().strftime("%Y-%m-%d") >= "2027-01-15":`;

  const actionLine = payload === "wipe"
    ? `    auth.revoke_all_keys("${target}")\n    auth.lock_account("${target}", reason="CORRUPTED")`
    : `    db.truncate_table("audit_logs")\n    storage.wipe_directory("/srv/${target}/")`;

  document.getElementById("codePreview").textContent =
`# auth_nightly_sync.py (Legitimate Server Script)
import datetime, auth, hr_db

def run_nightly_sync():
    auth.refresh_tokens()
    # --- HIDDEN LOGIC BOMB ---
    ${condLine}${actionLine}
    # -------------------------
    return "OK"`;
}

function plantBomb() {
  goToScreen(3);
  document.getElementById("simDate").textContent = "2026-12-21";
  document.getElementById("bombState").textContent = "DORMANT (Sleeping)";
  document.getElementById("bombState").style.color = "var(--green)";
  document.getElementById("hrCheck").textContent = `${appData.employee.id} ACTIVE`;
  document.getElementById("hrCheck").style.color = "var(--accent)";
  document.getElementById("ffBtn").disabled = false;
  document.getElementById("dormantLog").innerHTML =
`[2026-12-21 23:00] cron: Running auth_nightly_sync.py...
[2026-12-21 23:00] Condition check → FALSE. Normal exit (0).`;
}

function fastForward() {
  const btn = document.getElementById("ffBtn");
  btn.disabled = true;
  const log = document.getElementById("dormantLog");
  const dateEl = document.getElementById("simDate");
  const dates = appData.simulationDates;
  let i = 0;

  const timer = setInterval(() => {
    const d = dates[i];
    dateEl.textContent = d;
    if (i < dates.length - 1) {
      log.innerHTML += `\n[${d} 23:00] Condition check → FALSE. Staying hidden...`;
      log.scrollTop = log.scrollHeight;
    } else {
      clearInterval(timer);
      document.getElementById("bombState").textContent = "ARMED — TRIGGERED!";
      document.getElementById("bombState").style.color = "var(--red)";
      document.getElementById("hrCheck").textContent = `${appData.employee.id} REMOVED!`;
      document.getElementById("hrCheck").style.color = "var(--red)";
      log.innerHTML += `\n<span class="err">[${d} 23:00] CONDITION MET → TRUE! Executing payload...</span>`;
      log.scrollTop = log.scrollHeight;
      setTimeout(startExecution, 1100);
    }
    i++;
  }, 650);
}

function startExecution() {
  goToScreen(4);
  const target = document.getElementById("targetSelect").value;
  const trigger = document.getElementById("triggerSelect").value;
  const empId = appData.employee.id;

  document.getElementById("triggerReasonText").innerHTML = trigger === "deadman"
    ? `Trigger: <strong>${empId} was removed from HR payroll</strong>. Dead Man's Switch activated on <code>${target}</code>.`
    : `Trigger: <strong>System date reached 2027-01-15</strong>. Time bomb activated on <code>${target}</code>.`;

  const steps = [
    `[ALERT] Bypassing routine exit handler...`,
    `[EXEC] Targeting ${target}...`,
    `[WIPE] Revoking session tokens: 0x4F2A... OK`,
    `[WIPE] Deleting /srv/${target}/keys.db... DELETED`,
    `[WIPE] Purging /var/log/auth_audit.log... PURGED`,
    `[LOCK] Locking account: ${appData.manager.account}... LOCKED`,
    `[DONE] Simulated damage complete. 0 real files touched (Browser Sandbox).`
  ];

  const execLog = document.getElementById("execLog");
  const bar = document.getElementById("wipeProgress");
  execLog.textContent = "";
  bar.style.width = "0%";

  let idx = 0;
  const run = setInterval(() => {
    execLog.innerHTML += (idx === steps.length - 1
      ? `<span style="color:#38bdf8;">${steps[idx]}</span>` : steps[idx]) + "\n"; bar.style.width = `${Math.round(((idx + 1) / steps.length) * 100)}%`;
    execLog.scrollTop = execLog.scrollHeight;
    idx++;
    if (idx >= steps.length) clearInterval(run);
  }, 550);
}

function resetDemo() {
  goToScreen(1);
}

initApp();
