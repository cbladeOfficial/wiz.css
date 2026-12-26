const exprEl = document.getElementById("calcExpr");
const valEl = document.getElementById("calcValue");
const displayEl = document.getElementById("calcDisplay");
const copyBtn = document.getElementById("calcCopyBtn");
const gridEl = document.getElementById("calcGrid");

let expr = "";
let evaluated = false;

const opDisplay = { "*": "×", "/": "÷", "-": "−", "+": "+" };

function render() {
  if (!expr) {
    valEl.textContent = "0";
    exprEl.textContent = "";
    return;
  }
  const fixed = expr.replace(/[*/\-+]/g, (m) => opDisplay[m] || m);
  valEl.textContent = fixed;
}

function appendValue(val) {
  if (evaluated && /[0-9.(]/.test(val)) {
    expr = "";
  }
  evaluated = false;

  if (val === ".") {
    const lastSeg = expr.split(/[+\-*/()]/).pop();
    if (lastSeg.includes(".")) return;
    if (lastSeg === "") expr += 0;
  }

  expr += val;
  render();
}

function appendOperator(op) {
  evaluated = false;
  if (!expr && op !== "-") return;
  if (/[+\-*/]$/.test(expr)) {
    expr = expr.slice(0, -1) + op;
  } else {
    expr += op;
  }
  render();
}

function appendParens() {
  if (evaluated) {
    expr = "";
    evaluated = false;
  }
  const openCount = (expr.match(/\(/g) || []).length;
  const closeCount = (expr.match(/\)/g) || []).length;
  const last = expr.slice(-1);

  if (!expr || /[+\-*/(]/.test(last)) {
    expr += "(";
  } else if (openCount > closeCount) {
    expr += ")";
  } else {
    expr += "*(";
  }
  render();
}

function clearAll() {
  expr = "";
  evaluated = false;
  render();
}

function backspace() {
  if (evaluated) return clearAll();
  expr = expr.slice(0, -1);
  render();
}

function evaluate() {
  if (!expr) return;

  let balanced = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");

  const openCount = (balanced.match(/\(/g) || []).length;
  const closeCount = (balanced.match(/\)/g) || []).length;
  if (openCount > closeCount) {
    balanced += ")".repeat(openCount - closeCount);
  }

  console.log("evaluating:", JSON.stringify(balanced));

  if (!/^[0-9+\-*/().\s]+$/.test(balanced)) {
    valEl.textContent = "Error (char)";
    return;
  }

  //no. only
  if (!/^[0-9+\-*/().\s]+$/.test(balanced)) return;

  try {
    const result = Function(`"use strict"; return (${balanced})`)();
    console.log("Result is:", result, "isFinite:", Number.isFinite(result));
    if (!Number.isFinite(result)) {
      exprEl.textContent = expr.replace(/[*/\-+]/g, (m) => opDisplay[m] || m);
      valEl.textContent = "Error";
      expr = "";
      evaluated = true;
      return;
    }
    const formatted = parseFloat(result.toPrecision(10)).toString();
    exprEl.textContent = `${balanced.replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−")} =`;
    expr = formatted;
    valEl.textContent = formatted;
    evaluated = true;
  } catch (err) {
    valEl.textContent = "Error";
    console.log("eval failed:", err);
    expr = "";
    evaluated = true;
  }
}

function copyResult() {
  const text = valEl?.textContent?.trim();
  if (!text || text === "Error") return;

  const done = () => {
    if (typeof showToast === "function") {
      showToast(`Copied: ${text}`, "calcApp");
    } else {
      console.log("Copied (missing toast):", text);
    }
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard
      .writeText(text)
      .then(done)
      .catch(() => execCopy(text, done));
  } else {
    execCopy(text, done);
  }
}

function execCopy(text, cb) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = fixed;
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand("copy");
  } catch {
    console.error("Unable to copy the text as this function is deprecated.");
  }
}

gridEl?.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.dataset.num !== undefined) appendValue(btn.dataset.num);
  else if (btn.dataset.op) appendOperator(btn.dataset.op);
  else if (btn.dataset.action === "parens") appendParens();
  else if (btn.dataset.action === "clear") clearAll();
  else if (btn.dataset.action === "back") backspace();
  else if (btn.dataset.action === "equals") evaluate();
});

displayEl?.addEventListener("click", copyResult);
copyBtn?.addEventListener("click", copyResult);

document.addEventListener("keydown", (e) => {
  if (
    (e.key >= "0" && e.key <= "9") ||
    e.key === "." ||
    e.key === "(" ||
    e.key === ")"
  ) {
    appendValue(e.key);
  } else if (["+", "-", "*", "/"].includes(e.key)) {
    appendOperator(e.key);
  } else if (e.key === "Enter" || e.key === "=") {
    e.preventDefault();
    evaluate();
  } else if (e.key === "Backspace") {
    backspace();
  } else if (e.key === "Escape") {
    clearAll();
  }
});

render();
