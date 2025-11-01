const get = (q, r = document) => r.querySelector(q)
const getall = (q, r = document) => [...r.querySelectorAll(q)]

function msg(msg, type) {
  const el = get("#msg")
  const icon = get("#toastIcon")
  const text = get("#msgtxt")

  text.textContent = msg
  icon.setAttribute(
    "icon",
    type === "success"
      ? "line-md:confirm-circle-twotone"
      : type === "error"
        ? "line-md:close-circle-twotone"
        : "line-md:information-twotone"
  )
  el.classList.add("show")
  el.classList.toggle("success", type === "success")
  el.classList.toggle("error", type === "error")
  clearTimeout(el._t)
  el._t = setTimeout(() => el.classList.remove("show"), 2300)
}

function tohex(b) {
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("")
}

async function letshash(p) {
  try {
    const enc = new TextEncoder().encode(p)
    const buf = await crypto.subtle.digest("SHA-256", enc)
    return tohex(buf)
  } catch {
    let x = 0
    for (const c of p) x = (x * 31 + c.charCodeAt(0)) >>> 0
    return ("00000000" + x.toString(16)).slice(-8) // Simple hash algo using the built in crypotgraphy lib (this is why web dev is so nice)
  }
}

const loaddata = () => JSON.parse(localStorage.getItem("users") || "{}")
const savefromjson = o => localStorage.setItem("users", JSON.stringify(o))

getall(".tab").forEach(t =>
  t.addEventListener("click", () => {
    getall(".tab").forEach(s => s.classList.remove("active"))
    t.classList.add("active")
    const id = t.dataset.tab
    getall(".panel").forEach(p => p.classList.toggle("active", p.id === id))
    ascale()
  })
)

function bindtoggle(input, btn) {
  const update = () =>
    btn.setAttribute(
      "icon",
      input.type === "password" ? "solar:eye-closed-linear" : "solar:eye-bold"
    )
  btn.addEventListener("click", () => {
    input.type = input.type === "password" ? "text" : "password"
    update()
  })
  update()
}

bindtoggle(get("#si_pass"), get("#si_toggle"))
bindtoggle(get("#su_pass"), get("#su_toggle1"))
bindtoggle(get("#su_confirm"), get("#su_toggle2"))

const reqs = {
  len: v => v.length >= 8,
  up: v => /[A-Z]/.test(v),
  low: v => /[a-z]/.test(v),
  num: v => /\d/.test(v),
  sym: v => /[^A-Za-z0-9]/.test(v)
}

const req = get("#req")
const supass = get("#su_pass")
let gstate = false

function requirements(show) {
  req.classList.toggle("show", show)
  ascale()
}

supass.addEventListener("focus", () => {
  if (!gstate) requirements(true)
})
supass.addEventListener("blur", () => requirements(false))

supass.addEventListener("input", e => {
  const v = e.target.value
  for (const [k, fn] of Object.entries(reqs)) {
    const row = get(`.req[data-k="${k}"]`)
    const ok = fn(v)
    row.classList.toggle("ok", ok)
    row.classList.toggle("bad", !ok)
    const icon = row.querySelector("iconify-icon")
    icon.setAttribute("icon", ok ? "line-md:confirm" : "line-md:close")
    icon.style.animation = "none"
    void icon.offsetWidth
    icon.style.animation = ""
  }
  gstate = Object.values(reqs).every(fn => fn(v))
})

get("#su_confirm").addEventListener("input", () => {
  const match =
    get("#su_confirm").value === get("#su_pass").value &&
    get("#su_pass").value.length > 0
  get("#confirmField").style.borderColor = match // Cool little boolean operation
    ? "rgba(55,214,122,.7)"
    : "rgba(255,92,122,.7)"
})

get("#signup").addEventListener("submit", async e => {
  e.preventDefault()
  const name = get("#su_name").value.trim()
  const email = get("#su_email").value.trim().toLowerCase()
  const pw = get("#su_pass").value
  const confirm = get("#su_confirm").value
  const allgood = Object.values(reqs).every(fn => fn(pw))
  if (!allgood) return msg("Please meet all password requirements.", "error")
  if (pw !== confirm) return msg("Passwords don’t match.", "error")

  const users = loaddata()
  if (users[email]) return msg("Account already exists for this email.", "error")

  users[email] = { name, pass: await letshash(pw), created: Date.now() }
  savefromjson(users)
  msg("Account created! You’re signed in.", "success")
  authshowaccount(email, pw)
})

get("#signin").addEventListener("submit", async e => {
  e.preventDefault()
  const email = get("#si_email").value.trim().toLowerCase()
  const pw = get("#si_pass").value
  const users = loaddata()
  const u = users[email]
  if (!u) return msg("No account found for that email.", "error")
  const ok = (await letshash(pw)) === u.pass
  if (!ok) return msg("Incorrect password.", "error")

  msg(`Signed in as ${u.name}.`, "success")
  authshowaccount(email, pw)
})

get("#demoFill").addEventListener("click", async () => {
  const email = "test@testing.com"
  const pw = "Test123!"
  get("#si_email").value = email
  get("#si_pass").value = pw

  const users = loaddata()
  if (!users[email]) {
    users[email] = { name: "Test User", pass: await letshash(pw), created: Date.now() }
    savefromjson(users)
  }

  msg("Test info filled. Press sign in the continue.", "success")
})

const board = get("#board")
let tcur = false
let rafid = 0
let tx = 0
let ty = 0
const base = { rx: 2, ry: -18 }
const limits = { x: 4, y: 6 }

function rax(e) {
  const r = board.getBoundingClientRect()
  const cx = (e.clientX - r.left) / r.width
  const cy = (e.clientY - r.top) / r.height
  tx = (cx - 0.5) * limits.y
  ty = (cy - 0.5) * limits.x
  if (!tcur) {
    tcur = true
    board.dataset.tilt = "on"
    doitagain()
  }
}

function doitagain() {
  rafid = requestAnimationFrame(doitagain)
  board.style.transform = `scale(var(--s)) rotateX(${base.rx - ty}deg) rotateY(${base.ry - tx}deg) translateZ(0)`
}

function stop() {
  cancelAnimationFrame(rafid)
  tcur = false
  board.dataset.tilt = "off"
  board.style.transform = `scale(var(--s)) rotateX(${base.rx}deg) rotateY(${base.ry}deg) translateZ(0)`
}

window.addEventListener("mousemove", rax)
window.addEventListener("mouseleave", stop)

function ascale() {
  const margin = 28
  board.style.setProperty("--s", "1")
  const rect = board.getBoundingClientRect()
  const scale = Math.min(1, (window.innerHeight - margin) / rect.height)
  board.style.setProperty("--s", String(Math.max(0.6, scale)))
}
window.addEventListener("resize", ascale)
window.addEventListener("load", ascale)

function switchto(id) {
  const panels = ["signin", "signup", "account"]
  panels.forEach(p => {
    const el = document.getElementById(p)
    if (el) el.classList.toggle("active", p === id)
  })
}

function showaccount(email, pw) {
  const users = JSON.parse(localStorage.getItem("users") || "{}")
  const u = users[email]
  if (!u) return
  const name = u.name || email.split("@")[0]
  const tabs = document.querySelector(".tabs")
  const passel = get("#pass")
  const welcome = get("#acct_welcome")
  const emailel = get("#acc_email")

  if (welcome) welcome.textContent = `Welcome, ${name}`
  if (emailel) emailel.value = email
  if (passel) {
    passel.value = pw || ""
    passel.type = "password"
  }

  if (tabs) tabs.style.display = "none"
  switchto("account")
  ascale()
}

function setacclistener() {
  const accpass = get("#pass")
  const acctoggle = get("#acc_toggle")

  if (accpass && acctoggle) {
    acctoggle.addEventListener("click", () => {
      if (!accpass.value) return
      accpass.type = accpass.type === "password" ? "text" : "password"
      acctoggle.setAttribute(
        "icon",
        accpass.type === "text" ? "solar:eye-closed-linear" : "solar:eye-bold"
      )
    })
  }

  const signout = get("#signout")
  if (signout) {
    signout.addEventListener("click", () => {
      const tabs = document.querySelector(".tabs")
      if (tabs) tabs.style.display = "flex"
      switchto("signin")
      msg("Signed out.", "success")
      ascale()
    })
  }
}

function authshowaccount(email, pw) {
  showaccount(email, pw)
}

window.addEventListener("load", setacclistener) // Our css is very gpu heavy so this can be vital for worse components
