const currentDisplay = document.getElementById("currentDisplay");
const previousDisplay = document.getElementById("previousDisplay");
const numberButtons = document.querySelectorAll("[data-number]");
const operatorButtons = document.querySelectorAll("[data-operator]");
const parenButtons = document.querySelectorAll("[data-paren]");
const clearBtn = document.getElementById("clearBtn");
const backspaceBtn = document.getElementById("backspaceBtn");
const equalsBtn = document.getElementById("equalsBtn");

// متغيرات حالة الآلة الحاسبة
let currentValue = "0";
let expressionTokens = []; // يخزن الأرقام والعمليات والأقواس بالترتيب
let shouldResetDisplay = false;
let justEvaluated = false;

// إضافة رقم أو نقطة عشرية
function appendNumber(number) {
    if (justEvaluated) {
        expressionTokens = [];
        currentValue = "0";
        justEvaluated = false;
        previousDisplay.textContent = "";
    }

    // إذا كان آخر رمز قوس إغلاق، نعتبرها عملية ضرب ضمنية أو نبدأ من جديد
    if (lastToken() === ")") {
        expressionTokens.push("*");
        currentValue = "0";
        shouldResetDisplay = false;
    }

    if (shouldResetDisplay) {
        currentValue = "0";
        shouldResetDisplay = false;
    }

    if (number === "." && currentValue.includes(".")) {
        return;
    }

    if (currentValue.length >= 12) {
        return;
    }

    if (currentValue === "0" && number !== ".") {
        currentValue = number;
    } else {
        currentValue += number;
    }

    setActiveOperator(null);
    updateDisplay();
}

numberButtons.forEach(button => {
    button.addEventListener("click", () => {
        appendNumber(button.dataset.number);
    });
});

// اختيار عملية حسابية
function chooseOperator(op) {
    if (justEvaluated) {
        expressionTokens = [currentValue];
        justEvaluated = false;
    } else if (lastToken() === ")") {
        // بعد قوس الإغلاق نضيف العملية مباشرة
    } else if (shouldResetDisplay && isOperator(lastToken())) {
        // استبدال العملية إذا ضغط المستخدم عملية أخرى مباشرة
        expressionTokens[expressionTokens.length - 1] = op;
        refreshPreviousDisplay();
        setActiveOperator(op);
        return;
    } else {
        expressionTokens.push(currentValue);
    }

    expressionTokens.push(op);
    shouldResetDisplay = true;

    refreshPreviousDisplay();
    setActiveOperator(op);
}

operatorButtons.forEach(button => {
    button.addEventListener("click", () => {
        chooseOperator(button.dataset.operator);
    });
});

// فتح قوس (
function openParenthesis() {
    if (justEvaluated) {
        expressionTokens = [];
        currentValue = "0";
        justEvaluated = false;
    }

    // إذا كتب المستخدم رقماً ثم ضغط "(" مباشرة (مثل: 5(2+3)) نضيف ضرباً ضمنياً
    if (!shouldResetDisplay && (expressionTokens.length > 0 || currentValue !== "0") && lastToken() !== "(") {
        expressionTokens.push(currentValue);
        expressionTokens.push("*");
    } else if (lastToken() === ")") {
        expressionTokens.push("*");
    }

    expressionTokens.push("(");
    currentValue = "0";
    shouldResetDisplay = false;

    setActiveOperator(null);
    refreshPreviousDisplay();
    updateDisplay();
}

// إغلاق قوس )
function closeParenthesis() {
    if (openParenCount() <= 0 || justEvaluated) {
        return;
    }

    // منع إغلاق قوس فارغ مباشرة مثل ()
    if (lastToken() === "(" && !shouldResetDisplay && currentValue === "0") {
        return;
    }

    // إذا كان آخر رمز عملية حسابية (مثل 5 + )) نحذف العملية الزائدة أو نستخدم الرقم الحالي
    if (lastToken() !== ")") {
        expressionTokens.push(currentValue);
    }

    expressionTokens.push(")");
    shouldResetDisplay = true;

    // حساب قيمة ما بداخل القوس لعرضها فوراً في الشاشة الرئيسية
    const subResult = evaluateLastGroup();
    if (subResult !== null) {
        currentValue = subResult.toString();
        updateDisplay();
    }

    setActiveOperator(null);
    refreshPreviousDisplay();
}

parenButtons.forEach(button => {
    button.addEventListener("click", () => {
        if (button.dataset.paren === "(") {
            openParenthesis();
        } else {
            closeParenthesis();
        }
    });
});

// حساب النتيجة النهائية عند الضغط على =
function equals() {
    if (justEvaluated) {
        return;
    }

    if (expressionTokens.length === 0) {
        return;
    }

    if (lastToken() !== ")") {
        if (isOperator(lastToken()) && shouldResetDisplay) {
            expressionTokens.pop(); // إزالة العملية الزائدة في النهاية إن وجدت
        } else {
            expressionTokens.push(currentValue);
        }
    }

    // إغلاق أي أقواس مفتوحة تلقائياً
    while (openParenCount() > 0) {
        expressionTokens.push(")");
    }

    const fullExpression = formatTokens(expressionTokens);
    const result = evaluateTokens([...expressionTokens]);

    if (result === null || !isFinite(result)) {
        showError();
        return;
    }

    const cleanResult = parseFloat(result.toFixed(8));
    previousDisplay.textContent = fullExpression + " =";
    currentValue = cleanResult.toString();

    expressionTokens = [];
    shouldResetDisplay = true;
    justEvaluated = true;

    setActiveOperator(null);
    updateDisplay();
}

equalsBtn.addEventListener("click", equals);

// مسح الكل
function clearCalculator() {
    currentValue = "0";
    expressionTokens = [];
    shouldResetDisplay = false;
    justEvaluated = false;

    previousDisplay.textContent = "";
    setActiveOperator(null);
    updateDisplay();
}

// حذف آخر خانة
function backspace() {
    if (justEvaluated || shouldResetDisplay) {
        return;
    }

    currentValue = currentValue.slice(0, -1);
    if (currentValue === "" || currentValue === "-") {
        currentValue = "0";
    }

    updateDisplay();
}

clearBtn.addEventListener("click", clearCalculator);
backspaceBtn.addEventListener("click", backspace);

// عرض الخطأ
function showError() {
    currentValue = "0";
    expressionTokens = [];
    shouldResetDisplay = true;
    justEvaluated = false;

    previousDisplay.textContent = "";
    setActiveOperator(null);
    currentDisplay.textContent = "خطأ";
}

// دوال مساعدة للتعامل مع الرموز والأقواس
function lastToken() {
    return expressionTokens[expressionTokens.length - 1];
}

function isOperator(token) {
    return ["+", "-", "*", "/", "%"].includes(token);
}

function openParenCount() {
    let count = 0;
    for (const t of expressionTokens) {
        if (t === "(") count++;
        if (t === ")") count--;
    }
    return count;
}

function formatTokens(tokens) {
    return tokens.map(t => (isOperator(t) ? ` ${t} ` : t)).join("").replace(/\s+/g, " ").trim();
}

function refreshPreviousDisplay() {
    previousDisplay.textContent = formatTokens(expressionTokens);
}

function setActiveOperator(op) {
    operatorButtons.forEach(button => {
        if (op !== null && button.dataset.operator === op) {
            button.classList.add("active");
        } else {
            button.classList.remove("active");
        }
    });
}

function updateDisplay() {
    let displayValue = currentValue;
    if (displayValue.length > 12) {
        displayValue = parseFloat(displayValue).toExponential(6);
    }
    currentDisplay.textContent = displayValue;
}

// تقييم آخر مجموعة أقواس أُغلقت لعرض ناتجها المؤقت
function evaluateLastGroup() {
    let depth = 0;
    let startIndex = -1;
    for (let i = expressionTokens.length - 1; i >= 0; i--) {
        if (expressionTokens[i] === ")") depth++;
        else if (expressionTokens[i] === "(") {
            depth--;
            if (depth === 0) {
                startIndex = i;
                break;
            }
        }
    }
    if (startIndex === -1) return null;
    const subTokens = expressionTokens.slice(startIndex + 1, expressionTokens.length - 1);
    const val = evaluateTokens(subTokens);
    return val !== null && isFinite(val) ? parseFloat(val.toFixed(8)) : null;
}

// محرك حساب التعبير الرياضي مع احترام الأقواس وأولوية العمليات (Shunting-yard)
function evaluateTokens(tokens) {
    const values = [];
    const ops = [];
    const precedence = { "+": 1, "-": 1, "*": 2, "/": 2, "%": 2 };

    function applyOp() {
        const op = ops.pop();
        const b = values.pop();
        const a = values.pop();
        if (a === undefined || b === undefined) return false;

        switch (op) {
            case "+": values.push(a + b); break;
            case "-": values.push(a - b); break;
            case "*": values.push(a * b); break;
            case "/":
                if (b === 0) return false;
                values.push(a / b);
                break;
            case "%":
                if (b === 0) return false;
                values.push(a % b);
                break;
        }
        return true;
    }

    for (const token of tokens) {
        if (token === "(") {
            ops.push(token);
        } else if (token === ")") {
            while (ops.length && ops[ops.length - 1] !== "(") {
                if (!applyOp()) return null;
            }
            ops.pop(); // إزالة '('
        } else if (isOperator(token)) {
            while (
                ops.length &&
                ops[ops.length - 1] !== "(" &&
                precedence[ops[ops.length - 1]] >= precedence[token]
            ) {
                if (!applyOp()) return null;
            }
            ops.push(token);
        } else {
            const num = parseFloat(token);
            if (isNaN(num)) return null;
            values.push(num);
        }
    }

    while (ops.length) {
        if (!applyOp()) return null;
    }

    return values.length === 1 ? values[0] : null;
}

// دعم لوحة المفاتيح
document.addEventListener("keydown", function(event) {
    const key = event.key;

    if ((key >= "0" && key <= "9") || key === ".") {
        appendNumber(key);
    } else if (["+", "-", "*", "/", "%"].includes(key)) {
        event.preventDefault();
        chooseOperator(key);
    } else if (key === "(") {
        openParenthesis();
    } else if (key === ")") {
        closeParenthesis();
    } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        equals();
    } else if (key === "Escape") {
        clearCalculator();
    } else if (key === "Backspace") {
        backspace();
    }
});

updateDisplay();