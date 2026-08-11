/* ==========================================================
   Student Registration Manager
   Class-based structure with localStorage persistence
   ========================================================== */

class RegistrationStore {
  constructor(storageKey) {
    this.storageKey = storageKey;
    this.records = this.load();
    this.counter = this.records.reduce((max, r) => Math.max(max, r.seq), 0) + 1;
  }

  load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  persist() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.records));
  }

  add(data) {
    const record = { seq: this.counter++, ...data };
    this.records.push(record);
    this.persist();
    return record;
  }

  update(seq, data) {
    const i = this.records.findIndex((r) => r.seq === seq);
    if (i === -1) return;
    this.records[i] = { ...this.records[i], ...data };
    this.persist();
  }

  remove(seq) {
    this.records = this.records.filter((r) => r.seq !== seq);
    this.persist();
  }

  find(seq) {
    return this.records.find((r) => r.seq === seq);
  }

  all() {
    return this.records;
  }
}

/* ---------------- Validators ---------------- */
const Validators = {
  name(value) {
    const v = value.trim();
    if (!v) return "Please enter the student's name.";
    if (v.length < 3) return "Name looks too short.";
    if (!/^[A-Za-z\s.'-]+$/.test(v)) return "Only letters and spaces are allowed.";
    return "";
  },
  email(value) {
    const v = value.trim();
    if (!v) return "Please enter an email address.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "That email doesn't look valid.";
    return "";
  },
  phone(value) {
    const v = value.trim();
    if (!v) return "Please enter a phone number.";
    const digitCount = v.replace(/\D/g, "").length;
    if (digitCount < 10 || digitCount > 12) return "Use a 10–12 digit phone number.";
    if (!/^[0-9+\-\s()]+$/.test(v)) return "Only digits, spaces, + - ( ) are allowed.";
    return "";
  },
  course(value) {
    const v = value.trim();
    if (!v) return "Please enter a course name.";
    if (v.length < 2) return "Course name looks too short.";
    return "";
  },
};

/* ---------------- App ---------------- */
class RegistrationApp {
  constructor() {
    this.store = new RegistrationStore("registration-ledger-v1");
    this.editingSeq = null;
    this.searchTerm = "";

    this.cacheDom();
    this.bindEvents();
    this.render();
  }

  cacheDom() {
    this.form = document.getElementById("registerForm");
    this.fields = {
      name: document.getElementById("studentName"),
      email: document.getElementById("studentEmail"),
      phone: document.getElementById("studentPhone"),
      course: document.getElementById("studentCourse"),
    };
    this.hints = {
      name: document.getElementById("studentNameHint"),
      email: document.getElementById("studentEmailHint"),
      phone: document.getElementById("studentPhoneHint"),
      course: document.getElementById("studentCourseHint"),
    };
    this.recordIdInput = document.getElementById("recordId");
    this.panelTitle = document.getElementById("panelTitle");
    this.saveBtn = document.getElementById("saveBtn");
    this.discardBtn = document.getElementById("discardBtn");
    this.searchBox = document.getElementById("searchBox");
    this.ledgerBody = document.getElementById("ledgerBody");
    this.emptyNote = document.getElementById("emptyNote");
    this.statTotal = document.getElementById("statTotal");
    this.statCourses = document.getElementById("statCourses");
  }

  bindEvents() {
    this.form.addEventListener("submit", (e) => this.handleSubmit(e));
    this.discardBtn.addEventListener("click", () => this.exitEditMode());

    Object.entries(this.fields).forEach(([key, input]) => {
      input.addEventListener("blur", () => this.validateOne(key));
      input.addEventListener("input", () => {
        if (input.classList.contains("error")) this.validateOne(key);
      });
    });

    this.searchBox.addEventListener("input", () => {
      this.searchTerm = this.searchBox.value.trim().toLowerCase();
      this.render();
    });

    // single delegated listener, bound once — never re-attached on render
    this.ledgerBody.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const seq = Number(btn.dataset.seq);
      if (btn.classList.contains("edit")) this.beginEdit(seq);
      if (btn.classList.contains("remove")) this.removeRecord(seq);
    });
  }

  validateOne(key) {
    const message = Validators[key](this.fields[key].value);
    const input = this.fields[key];
    const hint = this.hints[key];
    if (message) {
      input.classList.add("error");
      hint.textContent = message;
      hint.classList.add("show");
    } else {
      input.classList.remove("error");
      hint.textContent = "";
      hint.classList.remove("show");
    }
    return !message;
  }

  validateAll() {
    return Object.keys(this.fields)
      .map((key) => this.validateOne(key))
      .every(Boolean);
  }

  handleSubmit(e) {
    e.preventDefault();
    if (!this.validateAll()) return;

    const data = {
      name: this.fields.name.value.trim(),
      email: this.fields.email.value.trim(),
      phone: this.fields.phone.value.trim(),
      course: this.fields.course.value.trim(),
    };

    if (this.editingSeq !== null) {
      this.store.update(this.editingSeq, data);
      this.exitEditMode();
    } else {
      this.store.add(data);
    }

    this.resetForm();
    this.render();
  }

  resetForm() {
    this.form.reset();
    Object.keys(this.fields).forEach((key) => {
      this.fields[key].classList.remove("error");
      this.hints[key].classList.remove("show");
      this.hints[key].textContent = "";
    });
    // drop focus so no pending blur/validation fires on the next click elsewhere
    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
  }

  beginEdit(seq) {
    const record = this.store.find(seq);
    if (!record) return;

    this.editingSeq = seq;
    this.recordIdInput.value = seq;
    this.fields.name.value = record.name;
    this.fields.email.value = record.email;
    this.fields.phone.value = record.phone;
    this.fields.course.value = record.course;

    this.panelTitle.textContent = "Update Registration";
    this.saveBtn.textContent = "Save Changes";
    this.discardBtn.classList.remove("d-none");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  exitEditMode() {
    this.editingSeq = null;
    this.recordIdInput.value = "";
    this.panelTitle.textContent = "Register a Student";
    this.saveBtn.textContent = "Save Registration";
    this.discardBtn.classList.add("d-none");
    this.resetForm();
  }

  removeRecord(seq) {
    this.store.remove(seq);
    if (this.editingSeq === seq) this.exitEditMode();
    this.render();
  }

  visibleRecords() {
    const all = this.store.all();
    if (!this.searchTerm) return all;
    return all.filter(
      (r) =>
        r.name.toLowerCase().includes(this.searchTerm) ||
        r.course.toLowerCase().includes(this.searchTerm)
    );
  }

  render() {
    const records = this.visibleRecords();
    this.ledgerBody.innerHTML = "";

    records.forEach((r) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>
          <span class="student-name">${escapeHtml(r.name)}</span>
          <span class="record-id">REG-${String(r.seq).padStart(3, "0")}</span>
        </td>
        <td>
          <span class="contact-email">${escapeHtml(r.email)}</span>
          <span class="contact-phone">${escapeHtml(r.phone)}</span>
        </td>
        <td><span class="course-pill">${escapeHtml(r.course)}</span></td>
        <td class="row-actions">
          <button type="button" class="icon-btn edit" data-seq="${r.seq}">Edit</button>
          <button type="button" class="icon-btn remove" data-seq="${r.seq}">Remove</button>
        </td>
      `;
      this.ledgerBody.appendChild(tr);
    });

    this.emptyNote.style.display = records.length === 0 ? "block" : "none";

    const all = this.store.all();
    this.statTotal.textContent = all.length;
    this.statCourses.textContent = new Set(all.map((r) => r.course.toLowerCase())).size;
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

document.addEventListener("DOMContentLoaded", () => new RegistrationApp());
