const SUPABASE_CONFIG = window.PMB_SUPABASE_CONFIG || {};

const supabaseClient =
  window.supabase &&
  SUPABASE_CONFIG.url.startsWith("http") &&
  SUPABASE_CONFIG.anonKey &&
  !SUPABASE_CONFIG.anonKey.startsWith("ISI_")
    ? window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey)
    : null;

const createEmptyEducationRecord = () => ({
  institution: "",
  level: "",
  npsn: "",
  status: "",
  graduationYear: "",
  major: ""
});

const createEmptyOrganizationRecord = () => ({
  name: "",
  position: "",
  period: "",
  description: ""
});

const createEmptyBiodataDetails = () => ({
  personal: {
    rt: "",
    rw: "",
    village: "",
    district: "",
    postalCode: "",
    guardianName: "",
    identityType: "",
    identityNumber: "",
    citizenship: "",
    fundingSource: "",
    otherFundingSource: "",
    religion: "",
    bloodType: "",
    insuranceNumber: "",
    nisn: "",
    disability: "",
    personalOccupation: ""
  },
  educationHistory: [createEmptyEducationRecord(), createEmptyEducationRecord()],
  family: {
    firstGeneration: "",
    fatherName: "",
    fatherStatus: "",
    motherStatus: "",
    fatherJobCategory: "",
    fatherInstitution: "",
    fatherJobType: "",
    fatherJobLevel: "",
    parentPhone: "",
    birthOrder: "",
    fatherOccupationDescription: "",
    motherJobCategory: "",
    motherInstitution: "",
    motherJobType: "",
    motherJobLevel: "",
    motherOccupationDescription: "",
    fatherIdNumber: "",
    motherIdNumber: "",
    familyCardNumber: ""
  },
  organizations: [],
  biodataCompleted: false
});
const normalizeEducationHistory = (history) => {
  const records = Array.isArray(history)
    ? history.map((record) => ({ ...createEmptyEducationRecord(), ...(record || {}) }))
    : [];
  while (records.length < 2) records.push(createEmptyEducationRecord());
  return records;
};

const initialState = {
  role: "applicant",
  activePage: "overview",
  applicant: {
    id: null,
    name: "",
    email: "",
    phone: "",
    birthPlace: "",
    birthDate: "",
    gender: "",
    address: "",
    school: "",
    biodataDetails: createEmptyBiodataDetails(),
    registrationNumber: "",
    studyChoice: "",
    secondChoice: "",
    path: "",
    documents: {},
    verification: "Draft",
    result: "Belum diumumkan",
    reviewNote: ""
  },
  applicants: [],
  programs: [
    { name: "Informatika", faculty: "Fakultas Teknologi", quota: 120, icon: "⌘", description: "Bangun solusi digital untuk masa depan." },
    { name: "Manajemen", faculty: "Fakultas Ekonomi", quota: 100, icon: "↗", description: "Pimpin bisnis dan ciptakan peluang." },
    { name: "Psikologi", faculty: "Fakultas Humaniora", quota: 80, icon: "◉", description: "Pahami manusia, hadirkan perubahan." },
    { name: "Ilmu Komunikasi", faculty: "Fakultas Humaniora", quota: 90, icon: "✳", description: "Ceritakan ide yang menggerakkan dunia." },
    { name: "Sistem Informasi", faculty: "Fakultas Teknologi", quota: 90, icon: "▦", description: "Hubungkan teknologi dan strategi bisnis." },
    { name: "Akuntansi", faculty: "Fakultas Ekonomi", quota: 80, icon: "◫", description: "Jadi ahli keuangan yang berdampak." },
    { name: "Desain Komunikasi Visual", faculty: "Fakultas Desain", quota: 60, icon: "✎", description: "Wujudkan gagasan melalui desain." },
    { name: "Teknik Industri", faculty: "Fakultas Teknologi", quota: 75, icon: "⚙", description: "Rancang sistem yang lebih efisien." }
  ],
  schedules: [
    { date: "01 Apr – 30 Jun 2026", title: "Pendaftaran gelombang 1", status: "Selesai" },
    { date: "05 Jul 2026", title: "Ujian seleksi gelombang 1", status: "Selesai" },
    { date: "12 Jul 2026", title: "Pengumuman hasil seleksi", status: "Selesai" }
  ],
  routes: [
    { name: "Reguler", description: "Seleksi melalui tes potensi akademik berbasis komputer.", status: "Aktif" },
    { name: "Prestasi", description: "Apresiasi untuk pencapaian akademik maupun non-akademik.", status: "Aktif" },
    { name: "Beasiswa", description: "Dukungan pendidikan untuk potensi yang layak diperjuangkan.", status: "Aktif" }
  ],
  announcements: [
    { date: "INFO PMB", title: "Pantau informasi penerimaan mahasiswa baru", body: "Jadwal dan persyaratan terbaru akan diumumkan melalui portal PMB." },
    { date: "INFO BEASISWA", title: "Tanyakan informasi beasiswa", body: "Hubungi tim PMB untuk mengetahui persyaratan, kuota, dan jadwal beasiswa." },
    { date: "PROGRAM STUDI", title: "Kenali program studi pilihanmu", body: "Telusuri informasi program studi dan jalur penerimaan yang tersedia." }
  ]
};

const readState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("cakrawala-pmb-state"));
    if (!saved) return structuredClone(initialState);
    const savedApplicant = saved.applicant?.id ? saved.applicant : initialState.applicant;
    return {
      ...structuredClone(initialState),
      ...saved,
      applicant: {
        ...initialState.applicant,
        ...savedApplicant,
        biodataDetails: {
          ...createEmptyBiodataDetails(),
          ...(savedApplicant.biodataDetails || {}),
          personal: { ...createEmptyBiodataDetails().personal, ...savedApplicant.biodataDetails?.personal },
          family: { ...createEmptyBiodataDetails().family, ...savedApplicant.biodataDetails?.family },
          educationHistory: normalizeEducationHistory(savedApplicant.biodataDetails?.educationHistory),
          organizations: savedApplicant.biodataDetails?.organizations || []
        }
      },
      applicants: (saved.applicants || []).filter((applicant) => Boolean(applicant.createdAt && applicant.biodataDetails)),
      programs: saved.programs || structuredClone(initialState.programs),
      schedules: saved.schedules || structuredClone(initialState.schedules),
      routes: saved.routes || structuredClone(initialState.routes),
      announcements: saved.announcements || structuredClone(initialState.announcements)
    };
  } catch (error) {
    console.error("Tidak dapat membaca data PMB tersimpan.", error);
    return structuredClone(initialState);
  }
};

let state = readState();
let toastTimer;
let saveNoticeTimer;
let savedPortalContent;
let passwordRecoveryFormShown = false;
let activeBiodataSection = "personal";
const $ = (selector, root = document) => root.querySelector(selector);
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const save = () => localStorage.setItem("cakrawala-pmb-state", JSON.stringify(state));
const toast = (message) => {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 2600);
};
const showSaveNotice = (message) => {
  const dashboardContent = $("#dashboardContent");
  if (!dashboardContent) return;

  dashboardContent.querySelector(".save-notice")?.remove();
  const notice = document.createElement("div");
  notice.className = "save-notice";
  notice.setAttribute("role", "status");
  notice.setAttribute("aria-live", "polite");
  notice.textContent = `✓ ${message}`;
  dashboardContent.prepend(notice);

  clearTimeout(saveNoticeTimer);
  saveNoticeTimer = setTimeout(() => notice.remove(), 5000);
};
const setAuthenticatedNavigation = (authenticated) => {
  const headerActions = $("#headerActions");
  const dashboardLink = $("#dashboardLink");
  if (headerActions) {
    headerActions.classList.toggle("hidden", authenticated);
    headerActions.setAttribute("aria-hidden", String(authenticated));
  }
  if (dashboardLink) {
    dashboardLink.classList.toggle("hidden", !authenticated);
    dashboardLink.setAttribute("aria-hidden", String(!authenticated));
  }
};

const setAddressBarPath = (targetPath) => {
  if (window.location.pathname !== targetPath) {
    window.history.pushState({ path: targetPath }, "", targetPath);
  }
};
const syncUrlForRole = (role) => setAddressBarPath(role === "admin" ? "/admin" : "/login");
const syncUrlForHome = () => setAddressBarPath("/");

const mapRowToApplicant = (row) => ({
  id: row.user_id,
  name: row.full_name || "Calon Mahasiswa",
  email: row.email || "",
  phone: row.phone || "",
  birthPlace: row.birth_place || "",
  birthDate: row.birth_date || "",
  gender: row.gender || "",
  address: row.address || "",
  school: row.school || "",
  biodataDetails: {
    ...createEmptyBiodataDetails(),
    ...(row.biodata_details || {}),
    personal: { ...createEmptyBiodataDetails().personal, ...(row.biodata_details?.personal || {}) },
    family: { ...createEmptyBiodataDetails().family, ...(row.biodata_details?.family || {}) },
    educationHistory: normalizeEducationHistory(row.biodata_details?.educationHistory),
    organizations: row.biodata_details?.organizations || [],
    biodataCompleted: Boolean(row.biodata_details?.biodataCompleted)
  },
  registrationNumber: row.registration_number || "",
  studyChoice: row.study_choice || "",
  secondChoice: row.second_choice || "",
  path: row.path || "",
  documents: row.documents || {},
  verification: row.verification || "Draft",
  result: row.result || "Belum diumumkan",
  reviewNote: row.review_note || "",
  createdAt: row.created_at || ""
});

const mapApplicantToDbPayload = (applicant, role = "applicant") => ({
  role,
  registration_number: applicant.registrationNumber,
  full_name: applicant.name,
  email: applicant.email,
  phone: applicant.phone || "",
  birth_place: applicant.birthPlace || "",
  birth_date: applicant.birthDate ? applicant.birthDate : null,
  gender: applicant.gender || "Perempuan",
  address: applicant.address || "",
  school: applicant.school || "",
  biodata_details: applicant.biodataDetails || createEmptyBiodataDetails(),
  study_choice: applicant.studyChoice || "Informatika",
  second_choice: applicant.secondChoice || "Sistem Informasi",
  path: applicant.path || "Reguler",
  documents: applicant.documents || {},
  verification: applicant.verification || "Draft",
  result: applicant.result || "Belum diumumkan",
  review_note: applicant.reviewNote || ""
});

async function syncProfilesFromSupabase() {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    console.warn("Gagal mengambil profil dari Supabase:", error.message);
    return;
  }
  const rows = Array.isArray(data) ? data : [];
  const applicantRows = rows.filter((row) => row.role !== "admin");
  const applicants = applicantRows.map((row) => {
    const applicant = mapRowToApplicant(row);
    return {
      number: applicant.registrationNumber,
      name: applicant.name,
      study: applicant.studyChoice,
      secondChoice: applicant.secondChoice,
      path: applicant.path,
      status: applicant.verification,
      result: applicant.result,
      reviewNote: applicant.reviewNote,
      documents: applicant.documents,
      email: applicant.email,
      phone: applicant.phone,
      birthPlace: applicant.birthPlace,
      birthDate: applicant.birthDate,
      gender: applicant.gender,
      address: applicant.address,
      school: applicant.school,
      biodataDetails: applicant.biodataDetails,
      createdAt: applicant.createdAt
    };
  });
  state.applicants = applicants;
  const { data: sessionData } = await supabaseClient.auth.getSession();
  const matched = applicantRows.find((row) => row.user_id === sessionData.session?.user.id);

  if (matched) {
    state.applicant = mapRowToApplicant(matched);
  }
  save();
}

async function upsertProfileToSupabase(applicantData, role = "applicant", authUserId = null) {
  if (!supabaseClient) return null;
  const payload = mapApplicantToDbPayload(applicantData, role);
  if (authUserId) payload.user_id = authUserId;

  const { data, error } = await supabaseClient
    .from("profiles")
    .upsert(payload, { onConflict: "registration_number" })
    .select()
    .single();

  if (error) {
    console.warn("Gagal menyimpan profil ke Supabase:", error.message);
    return { error };
  }
  return { data };
}

async function updateApplicantFieldsInSupabase(registrationNumber, updates) {
  if (!supabaseClient || !registrationNumber) return { error: new Error("Supabase atau nomor pendaftaran tidak tersedia.") };
  const { data, error } = await supabaseClient
    .from("profiles")
    .update(updates)
    .eq("registration_number", registrationNumber)
    .select("registration_number");

  if (error) {
    console.warn("Gagal memperbarui data di Supabase:", error.message);
    return { error };
  }
  if (data?.length) return { error: null };

  return { error: new Error(`Pendaftar ${registrationNumber} tidak ditemukan di Supabase.`) };
}

async function syncPortalContentFromSupabase() {
  if (!supabaseClient) return;
  savedPortalContent = structuredClone({
    programs: state.programs,
    schedules: state.schedules,
    routes: state.routes,
    announcements: state.announcements
  });
  const { data, error } = await supabaseClient
    .from("portal_content")
    .select("programs,schedules,routes,announcements")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    console.warn("Gagal mengambil konten portal dari Supabase:", error.message);
    return;
  }
  if (!data) {
    savedPortalContent = structuredClone({
      programs: state.programs,
      schedules: state.schedules,
      routes: state.routes,
      announcements: state.announcements
    });
    return;
  }
  state.programs = data.programs || state.programs;
  state.schedules = data.schedules || state.schedules;
  state.routes = data.routes || state.routes;
  state.announcements = data.announcements || state.announcements;
  savedPortalContent = structuredClone({
    programs: state.programs,
    schedules: state.schedules,
    routes: state.routes,
    announcements: state.announcements
  });
  save();
}

async function persistPortalContent() {
  try {
    if (!supabaseClient) throw new Error("Supabase belum dikonfigurasi untuk menyimpan konten portal.");
    const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) throw new Error("Silakan masuk kembali sebagai panitia.");

    const { error } = await supabaseClient.from("portal_content").upsert({
      id: 1,
      programs: state.programs,
      schedules: state.schedules,
      routes: state.routes,
      announcements: state.announcements,
      updated_by: sessionData.session.user.id
    });
    if (error) throw error;

    savedPortalContent = structuredClone({
      programs: state.programs,
      schedules: state.schedules,
      routes: state.routes,
      announcements: state.announcements
    });
  } catch (error) {
    if (savedPortalContent) Object.assign(state, structuredClone(savedPortalContent));
    save();
    renderPublic();
    if (state.activePage !== "home") renderDashboard();
    throw error;
  }
}

const navConfig = {
  applicant: [
    { group: "MENU PENDAFTAR", items: [["overview", "▦", "Ringkasan"], ["biodata", "◉", "Biodata & pilihan studi"], ["documents", "⇧", "Unggah berkas"]] },
    { group: "HASIL SELEKSI", items: [["verification", "✓", "Verifikasi berkas"], ["result", "✦", "Hasil seleksi"], ["proof", "▤", "Bukti pendaftaran"]] }
  ],
  admin: [
    { group: "MENU ADMIN", items: [["admin-overview", "▦", "Ringkasan"], ["applicants", "◉", "Data pendaftar"], ["verification-admin", "✓", "Pemeriksaan berkas"], ["results-admin", "✦", "Hasil seleksi"]] },
    { group: "PENGELOLAAN", items: [["programs-admin", "◇", "Program studi"], ["routes-admin", "↗", "Jalur pendaftaran"], ["schedule-admin", "▣", "Jadwal penerimaan"], ["announcements-admin", "▤", "Pengumuman"]] }
  ]
};
const pageTitles = {
  overview: "Ringkasan pendaftaran", biodata: "Biodata & pilihan studi", choices: "Biodata & pilihan studi", documents: "Unggah berkas",
  verification: "Hasil verifikasi", result: "Hasil seleksi", proof: "Bukti pendaftaran", "admin-overview": "Ringkasan admin",
  applicants: "Data pendaftar", "verification-admin": "Pemeriksaan berkas", "results-admin": "Hasil seleksi",
  "programs-admin": "Program studi", "routes-admin": "Jalur pendaftaran", "schedule-admin": "Jadwal penerimaan", "announcements-admin": "Pengumuman"
};

function renderPublic() {
  $("#publicPrograms").innerHTML = state.programs.map((program) => `<article class="program-card"><span class="program-icon">${escapeHTML(program.icon || "◇")}</span><h3>${escapeHTML(program.name)}</h3><p>${escapeHTML(program.description || program.faculty)}</p><div class="program-meta"><span>${escapeHTML(program.faculty)}</span><b>Kuota ${escapeHTML(program.quota)}</b></div></article>`).join("");
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  $("#quickProgramCount").textContent = state.programs.length;
  $("#quickRouteCount").textContent = state.routes.length;
  const upcomingSchedule = state.schedules.find((schedule) => ["Dibuka", "Segera"].includes(schedule.status));
  $("#registrationScheduleSummary").textContent = upcomingSchedule
    ? `${upcomingSchedule.title} · ${upcomingSchedule.date}${upcomingSchedule.time ? ` · ${upcomingSchedule.time} WIB` : ""}`
    : "Jadwal periode berikutnya belum diumumkan";
<<<<<<< HEAD
=======
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  const facultyCount = new Set(state.programs.map((program) => program.faculty).filter(Boolean)).size;
  $("#aboutStats").innerHTML = [
    [state.programs.length, "Program studi"],
    [facultyCount, "Fakultas"],
    [state.routes.length, "Jalur penerimaan"],
    ["120+", "Dosen"]
  ].map(([value, label]) => `<article class="about-stat"><strong>${escapeHTML(value)}</strong><span>${escapeHTML(label)}</span></article>`).join("");
  const accreditationRatings = {
    Informatika: "Baik Sekali",
    Manajemen: "Baik",
    Psikologi: "Baik Sekali",
    "Ilmu Komunikasi": "Baik",
    "Sistem Informasi": "Baik Sekali",
    Akuntansi: "Baik",
    "Desain Komunikasi Visual": "Baik",
    "Teknik Industri": "Baik Sekali"
  };
  $("#aboutAccreditations").innerHTML = `<article class="accreditation-card"><div><strong>Akreditasi institusi</strong><small>Universitas Cakrawala Nusantara</small></div><span>A</span></article>${state.programs.map((program) => `<article class="accreditation-card"><div><strong>${escapeHTML(program.name)}</strong><small>${escapeHTML(program.faculty || "Program studi")}</small></div><span>${escapeHTML(program.accreditation || accreditationRatings[program.name] || "Perlu diperbarui")}</span></article>`).join("")}`;
<<<<<<< HEAD
  $("#publicSchedules").innerHTML = state.schedules.map((schedule) => `<div><span class="schedule-date">${escapeHTML(schedule.date)}<small class="schedule-time">${escapeHTML(scheduleTimeLabel(schedule))}</small></span><strong>${escapeHTML(schedule.title)}</strong><span class="schedule-status ${schedule.status === "Dibuka" ? "" : "muted"}">${escapeHTML(schedule.status.toUpperCase())}</span></div>`).join("");
=======
<<<<<<< HEAD
  $("#publicSchedules").innerHTML = state.schedules.map((schedule) => `<div><span class="schedule-date">${escapeHTML(schedule.date)}</span><strong>${escapeHTML(schedule.title)}</strong><span class="schedule-status ${schedule.status === "Dibuka" ? "" : "muted"}">${escapeHTML(schedule.status.toUpperCase())}</span></div>`).join("");
=======
  $("#publicSchedules").innerHTML = state.schedules.map((schedule) => `<div><span class="schedule-date">${escapeHTML(schedule.date)}<small class="schedule-time">${escapeHTML(scheduleTimeLabel(schedule))}</small></span><strong>${escapeHTML(schedule.title)}</strong><span class="schedule-status ${schedule.status === "Dibuka" ? "" : "muted"}">${escapeHTML(schedule.status.toUpperCase())}</span></div>`).join("");
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  $("#publicPaths").innerHTML = state.routes.map((route, index) => `<article class="path-card"><span>0${index + 1}</span><h3>Jalur ${escapeHTML(route.name)}</h3><p>${escapeHTML(route.description)}</p><small>${escapeHTML(route.status.toUpperCase())}</small></article>`).join("");
  $("#publicAnnouncements").innerHTML = state.announcements.slice(0, 3).map((item) => `<article class="announcement-card"><small>${escapeHTML(item.date)}</small><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.body)}</p></article>`).join("");
}

function scheduleTimeLabel(schedule) {
  return schedule.time ? `${schedule.time} WIB` : "Waktu belum dicantumkan";
}

function showPage(page) {
  if (page === "choices") {
    activeBiodataSection = "choices";
    page = "biodata";
  }
  const blockedDocuments = page === "documents"
    && state.role !== "admin"
    && biodataCompletion(state.applicant).percent < 100;
  if (blockedDocuments) {
    page = "biodata";
    activeBiodataSection = "personal";
  }
  state.activePage = page;
  $(".site-header").classList.toggle("hidden", page !== "home");
  save();
  $("#homeView").classList.toggle("hidden", page !== "home");
  $("#dashboardView").classList.toggle("hidden", page === "home");
  if (page !== "home") renderDashboard();
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (blockedDocuments) toast("Lengkapi biodata dan pilihan studi sebelum membuka langkah berkas.");
}

const publicPageSections = {
  "/tentang": "profil",
  "/program-studi": "program",
  "/jalur-masuk": "jalur",
  "/jadwal": "jadwal",
  "/biaya": "biaya"
};

function showPublicPage(sectionId = null) {
  for (const section of $("#homeView").children) {
    section.classList.toggle("hidden", Boolean(sectionId) && section.id !== sectionId);
  }
  showPage("home");
}

function renderDashboard() {
  const admin = state.role === "admin";
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  if (!admin && state.activePage === "documents" && biodataCompletion(state.applicant).percent < 100) {
    state.activePage = "biodata";
    activeBiodataSection = "personal";
    save();
  }
<<<<<<< HEAD
=======
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  const displayName = admin ? "Admin PMB" : state.applicant.name || "Guest";
  $("#sideLabel").textContent = admin ? "AREA PANITIA" : "AREA PENDAFTAR";
  $("#sidebarName").textContent = displayName;
  $("#sidebarAvatar").textContent = displayName.trim().charAt(0).toLocaleUpperCase("id-ID") || "G";
  $("#sidebarRole").textContent = admin ? "Panitia penerimaan" : "Calon mahasiswa";
  $(".sidebar-help").classList.toggle("hidden", admin);
  $("#currentSection").textContent = pageTitles[state.activePage] || "Ringkasan";
  $("#dashboardNav").innerHTML = navConfig[state.role].map((group) => `<div class="nav-group-label">${group.group}</div>${group.items.map(([id, icon, label]) => `<button class="${state.activePage === id ? "active" : ""}" data-page="${id}"><span class="nav-icon">${icon}</span>${label}</button>`).join("")}`).join("");
  const biodataNotice = !admin && ["biodata", "choices", "documents"].includes(state.activePage) && state.applicant.biodataDetails?.biodataCompleted
    ? '<div class="biodata-complete-notice" role="status">✓ Biodata sudah lengkap dan tersimpan.</div>'
    : "";
  $("#dashboardContent").innerHTML = `${biodataNotice}${admin ? renderAdminPage(state.activePage) : renderApplicantPage(state.activePage)}`;
}

function pageHeading(title, subtitle, action = "") {
  return `<div class="dash-heading"><div><h1>${title}</h1><p>${subtitle}</p></div>${action}</div>`;
}
function statCard(label, value, note) {
  return `<article class="stat-card"><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`;
}
function statusBadge(value) {
  const klass = /Terverifikasi|Terkirim|Tersimpan|Lulus|Diterima|Dibuka|Aktif/i.test(value) ? "success" : /Perlu perbaikan|Tidak lulus|Ditolak/i.test(value) ? "danger" : "warning";
  return `<span class="status-badge ${klass}">${escapeHTML(value)}</span>`;
}
function progressMarkup(percent, label = "Progres pendaftaran") {
  return `<div class="progress-wrap"><div class="progress-label"><span>${label}</span><b>${percent}%</b></div><div class="progress-track"><span style="width:${percent}%"></span></div></div>`;
}
function greetingName(email, fallbackName) {
  if (fallbackName?.trim()) return fallbackName.trim().split(/\s+/)[0];
  const localPart = String(email || "").split("@")[0].split("+")[0];
  const nameParts = localPart.split(/[._-]+/).map((part) => part.replace(/\d+/g, "")).filter(Boolean);
  if (!nameParts.length) return "Mahasiswa";
  return nameParts.map((part) => part.charAt(0).toLocaleUpperCase("id-ID") + part.slice(1).toLocaleLowerCase("id-ID")).join(" ");
}
<<<<<<< HEAD
=======
<<<<<<< HEAD
function applicantJourney() {
  const applicant = state.applicant;
  const biodataComplete = ["name", "email", "phone", "gender"].every((key) => String(applicant[key] || "").trim());
=======
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e

const biodataSections = [
  { id: "personal", label: "Biodata Data Calon Mahasiswa" },
  { id: "education", label: "Riwayat Pendidikan" },
  { id: "family", label: "Informasi Keluarga" },
  { id: "organizations", label: "Riwayat Organisasi (Opsional)" },
  { id: "choices", label: "Pilihan Studi & Jalur" }
];
const educationFields = ["institution", "level", "npsn", "status", "graduationYear", "major"];
const familyFields = [
  "firstGeneration", "fatherName", "fatherStatus", "motherStatus", "fatherJobCategory", "fatherInstitution",
  "fatherJobType", "fatherJobLevel", "parentPhone", "birthOrder", "fatherOccupationDescription",
  "motherJobCategory", "motherInstitution", "motherJobType", "motherJobLevel", "motherOccupationDescription",
  "fatherIdNumber", "motherIdNumber", "familyCardNumber"
];
const requiredDocuments = ["ijazah", "identitas", "pasfoto", "rapor"];
const jobCategories = ["Tidak bekerja", "Pegawai Pemerintahan", "Pegawai Swasta", "Wiraswasta", "Lainnya"];

function biodataField(label, name, value, { type = "text", required = false, options = [], placeholder = "", maxLength = 0, min = "", max = "", hidden = false } = {}) {
  const id = `biodata-${name.replace(/[^A-Za-z0-9_-]/g, "-")}`;
  const requiredAttribute = required ? "required" : "";
  let control;
  if (type === "select") {
    control = `<select id="${id}" name="${name}" ${requiredAttribute}><option value="" ${value ? "" : "selected"} disabled>Pilih...</option>${options.map((option) => `<option value="${escapeHTML(option)}" ${value === option ? "selected" : ""}>${escapeHTML(option)}</option>`).join("")}</select>`;
  } else if (type === "textarea") {
    control = `<textarea id="${id}" name="${name}" ${requiredAttribute} placeholder="${escapeHTML(placeholder)}">${escapeHTML(value || "")}</textarea>`;
  } else {
    const lengthAttribute = maxLength ? `maxlength="${maxLength}"` : "";
    const minAttribute = min !== "" ? `min="${min}"` : "";
    const maxAttribute = max !== "" ? `max="${max}"` : "";
    control = `<input id="${id}" name="${name}" type="${type}" value="${escapeHTML(value || "")}" ${requiredAttribute} ${lengthAttribute} ${minAttribute} ${maxAttribute} placeholder="${escapeHTML(placeholder)}">`;
  }
  return `<div class="form-field" data-biodata-field="${name}" data-field-label="${escapeHTML(label)}" ${hidden ? "hidden" : ""}><label for="${id}">${escapeHTML(label)}${required ? " *" : " (Opsional)"}</label>${control}</div>`;
}

function updateBiodataFieldRequirement(name, required, visible = true) {
  const form = $("#biodataForm");
  if (!form) return;
  const field = $(`[data-biodata-field="${name}"]`, form);
  const control = field?.querySelector(`[name="${name}"]`);
  const label = field?.querySelector("label");
  if (!field || !control || !label) return;

  field.hidden = !visible;
  control.required = required;
  label.textContent = `${field.dataset.fieldLabel}${required ? " *" : " (Opsional)"}`;
}

function updateConditionalBiodataFields() {
  const fundingSource = $("#biodataForm [name='fundingSource']")?.value;
  updateBiodataFieldRequirement("otherFundingSource", fundingSource === "Lainnya");

  const fatherJobCategory = $("#biodataForm [name='family_fatherJobCategory']")?.value;
  const needsFatherJobDetails = Boolean(fatherJobCategory && fatherJobCategory !== "Tidak bekerja");
  for (const name of ["family_fatherInstitution", "family_fatherJobType", "family_fatherJobLevel"]) {
    updateBiodataFieldRequirement(name, needsFatherJobDetails, needsFatherJobDetails);
  }
  const motherJobCategory = $("#biodataForm [name='family_motherJobCategory']")?.value;
  const needsMotherJobDetails = Boolean(motherJobCategory && motherJobCategory !== "Tidak bekerja");
  for (const name of ["family_motherInstitution", "family_motherJobType", "family_motherJobLevel"]) {
    updateBiodataFieldRequirement(name, needsMotherJobDetails, needsMotherJobDetails);
  }

  const fatherHasOtherJob = fatherJobCategory === "Lainnya";
  updateBiodataFieldRequirement("family_fatherOccupationDescription", fatherHasOtherJob, fatherHasOtherJob);
  const motherHasOtherJob = motherJobCategory === "Lainnya";
  updateBiodataFieldRequirement("family_motherOccupationDescription", motherHasOtherJob, motherHasOtherJob);
}

function biodataDateField(label, value) {
  const dateParts = String(value || "").slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let selectedYear = dateParts?.[1] || "";
  let selectedMonth = dateParts?.[2] || "";
  let selectedDay = dateParts?.[3] || "";
  if (selectedYear) {
    const date = new Date(Number(selectedYear), Number(selectedMonth) - 1, Number(selectedDay));
    if (date.getFullYear() !== Number(selectedYear) || date.getMonth() + 1 !== Number(selectedMonth) || date.getDate() !== Number(selectedDay)) {
      selectedYear = "";
      selectedMonth = "";
      selectedDay = "";
    }
  }

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 121 }, (_, index) => currentYear - index);
  if (selectedYear && !years.includes(Number(selectedYear))) {
    years.push(Number(selectedYear));
    years.sort((a, b) => b - a);
  }
  const daysInMonth = selectedYear && selectedMonth
    ? new Date(Number(selectedYear), Number(selectedMonth), 0).getDate()
    : 31;
  const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  return `<div class="form-field"><span class="birth-date-label">${escapeHTML(label)} *</span><div class="birth-date-fields"><select id="birthDay" name="birthDay" aria-label="${escapeHTML(label)} - hari" required><option value="" disabled ${selectedDay ? "" : "selected"}>Hari</option>${Array.from({ length: daysInMonth }, (_, index) => String(index + 1).padStart(2, "0")).map((day) => `<option value="${day}" ${selectedDay === day ? "selected" : ""}>${day}</option>`).join("")}</select><select id="birthMonth" name="birthMonth" aria-label="${escapeHTML(label)} - bulan" required><option value="" disabled ${selectedMonth ? "" : "selected"}>Bulan</option>${months.map((month, index) => `<option value="${String(index + 1).padStart(2, "0")}" ${selectedMonth === String(index + 1).padStart(2, "0") ? "selected" : ""}>${month}</option>`).join("")}</select><select id="birthYear" name="birthYear" aria-label="${escapeHTML(label)} - tahun" required><option value="" disabled ${selectedYear ? "" : "selected"}>Tahun</option>${years.map((year) => `<option value="${year}" ${selectedYear === String(year) ? "selected" : ""}>${year}</option>`).join("")}</select></div></div>`;
}

function updateBirthDateDays() {
  const daySelect = $("#birthDay");
  const month = Number($("#birthMonth")?.value);
  const year = Number($("#birthYear")?.value);
  if (!daySelect) return;

  const previousDay = daySelect.value;
  const daysInMonth = month && year ? new Date(year, month, 0).getDate() : 31;
  daySelect.innerHTML = `<option value="" disabled>Hari</option>${Array.from({ length: daysInMonth }, (_, index) => String(index + 1).padStart(2, "0")).map((day) => `<option value="${day}">${day}</option>`).join("")}`;
  daySelect.value = previousDay && Number(previousDay) <= daysInMonth ? previousDay : "";
}

function biodataTableInput(label, name, value, required = false, type = "text") {
  return `<input name="${name}" type="${type}" value="${escapeHTML(value || "")}" aria-label="${escapeHTML(label)}" ${required ? "required" : ""}>`;
}

function biodataTableSelect(label, name, value, options, required = false) {
  const choices = value && !options.includes(value) ? [value, ...options] : options;
  return `<select name="${name}" aria-label="${escapeHTML(label)}" ${required ? "required" : ""}><option value="" disabled ${value ? "" : "selected"}>Pilih...</option>${choices.map((option) => `<option value="${escapeHTML(option)}" ${value === option ? "selected" : ""}>${escapeHTML(option)}</option>`).join("")}</select>`;
}

function biodataCompletion(applicant) {
  const details = applicant.biodataDetails || createEmptyBiodataDetails();
  const personal = details.personal || {};
  const family = details.family || {};
  const requiredValues = [
    applicant.name, applicant.email, applicant.phone, applicant.birthPlace, applicant.birthDate,
    applicant.gender, applicant.address,
    personal.rt, personal.rw, personal.village, personal.district, personal.postalCode,
    personal.guardianName, personal.identityType, personal.identityNumber, personal.citizenship,
    personal.fundingSource, personal.religion, personal.bloodType, personal.insuranceNumber,
    personal.nisn, personal.disability,
    ...((details.educationHistory || []).flatMap((record) => [
      record.institution, record.level, record.npsn, record.status, record.graduationYear
    ])),
    family.firstGeneration, family.fatherName, family.fatherStatus, family.motherStatus,
    family.fatherJobCategory, family.parentPhone, family.birthOrder, family.motherJobCategory,
    family.fatherIdNumber, family.motherIdNumber, family.familyCardNumber,
  ];
  if (personal.fundingSource === "Lainnya") requiredValues.push(personal.otherFundingSource);
  if (family.motherJobCategory && family.motherJobCategory !== "Tidak bekerja") {
    requiredValues.push(family.motherInstitution, family.motherJobType, family.motherJobLevel);
  }
  if (family.fatherJobCategory && family.fatherJobCategory !== "Tidak bekerja") {
    requiredValues.push(family.fatherInstitution, family.fatherJobType, family.fatherJobLevel);
  }
  if (family.fatherJobCategory === "Lainnya") requiredValues.push(family.fatherOccupationDescription);
  if (family.motherJobCategory === "Lainnya") requiredValues.push(family.motherOccupationDescription);
  const completed = requiredValues.filter((value) => String(value || "").trim()).length;
  const total = requiredValues.length;
  return { completed, total, percent: total ? Math.round((completed / total) * 100) : 0 };
}

function biodataSectionForm(title, description, fields) {
  return `<form id="biodataForm" class="panel-card"><div class="panel-heading"><div><h3>${title}</h3><p>${description}</p></div></div>${fields}<div class="form-actions"><button type="button" class="button button-primary" data-action="saveBiodataContinue">Simpan & lanjutkan <span>→</span></button></div></form>`;
}

function renderEducationHistory(a) {
  const history = a.biodataDetails.educationHistory;
  const educationLevels = ["TK/RA", "SD/MI", "SMP", "MTs", "SMA", "MA", "SMK"];
  const institutionStatuses = ["Negeri", "Swasta"];
  const columns = [
    ["institution", "Nama Instansi Pendidikan", true],
    ["level", "Jenjang Pendidikan", true],
    ["npsn", "NPSN", true],
    ["status", "Status Instansi", true],
    ["graduationYear", "Tahun Kelulusan", true],
    ["major", "Jurusan", false]
  ];
  return `<div class="table-wrap biodata-table-wrap"><table class="biodata-table"><thead><tr><th>No</th>${columns.map(([, label, required]) => `<th>${label}${required ? " *" : " (Opsional)"}</th>`).join("")}<th>Aksi</th></tr></thead><tbody>${history.map((record, index) => `<tr data-education-row="${index}"><td>${index + 1}</td>${columns.map(([key, label, required]) => {
    const fieldLabel = `Pendidikan ${index + 1}: ${label}${required ? " wajib diisi" : " opsional"}`;
    const fieldName = `education_${index}_${key}`;
    if (key === "level") return `<td>${biodataTableSelect(fieldLabel, fieldName, record[key], educationLevels, required)}</td>`;
    if (key === "status") return `<td>${biodataTableSelect(fieldLabel, fieldName, record[key], institutionStatuses, required)}</td>`;
    return `<td>${biodataTableInput(fieldLabel, fieldName, record[key], required, key === "graduationYear" ? "number" : "text")}</td>`;
  }).join("")}<td>${index >= 2 ? `<button type="button" class="table-action" data-action="removeEducationRow" data-index="${index}" aria-label="Hapus riwayat pendidikan ${index + 1}">Hapus</button>` : ""}</td></tr>`).join("")}</tbody></table></div><div class="biodata-history-actions"><button type="button" class="button button-outline" data-action="addEducationRow">＋ Tambah riwayat pendidikan</button><small>Isi minimal dua riwayat pendidikan. Jurusan bersifat opsional.</small></div>`;
}

function renderDocumentUploads(a) {
  const docs = [["ijazah", "Ijazah / surat keterangan lulus"], ["identitas", "Kartu identitas (KTP / KK)"], ["pasfoto", "Pas foto terbaru"], ["rapor", "Rapor semester 1–5"]];
  return `<div class="upload-grid">${docs.map(([key, title]) => `<label class="upload-card"><span class="upload-symbol">⇧</span><span><strong>${title} *</strong><small>${a.documents[key] ? escapeHTML(a.documents[key]) : "Belum diunggah · PDF / JPG / PNG / WEBP"}</small></span><span class="upload-action">${a.documents[key] ? "Ganti berkas" : "Pilih berkas"}<input type="file" data-document="${key}" accept=".pdf,.jpg,.jpeg,.png,.webp"></span></label>`).join("")}</div>`;
}

function renderStudyChoices(a) {
  const programChoiceDropdown = (fieldName, label, selectedProgram, excludedProgram = "") => {
    const selectedExists = state.programs.some((program) => program.name === selectedProgram);
    const selectionConflicts = selectedProgram && selectedProgram === excludedProgram;
    const currentSelection = selectedProgram && !selectedExists && !selectionConflicts
      ? `<option value="${escapeHTML(selectedProgram)}" selected>${escapeHTML(selectedProgram)}</option>`
      : "";
    const options = state.programs.map((program) => {
      const excluded = Boolean(excludedProgram && program.name === excludedProgram);
      return `<option value="${escapeHTML(program.name)}" ${excluded ? "disabled" : ""} ${selectedProgram === program.name && !excluded ? "selected" : ""}>${escapeHTML(program.name)}${program.faculty ? ` — ${escapeHTML(program.faculty)}` : ""}</option>`;
    }).join("");
    return `<label class="program-choice-field"><span>${label}</span><select name="${fieldName}" required><option value="" disabled ${!selectedProgram || selectionConflicts ? "selected" : ""}>Pilih program studi</option>${currentSelection}${options}</select></label>`;
  };
  const paths = [
    ["Reguler", "Seleksi tes akademik"],
    ["Prestasi", "Seleksi portofolio"],
    ["Beasiswa", "Beasiswa pendidikan"]
  ];
  const fields = `<div class="field-grid">${programChoiceDropdown("studyChoice", "Pilihan pertama *", a.studyChoice)}${programChoiceDropdown("secondChoice", "Pilihan kedua *", a.secondChoice, a.studyChoice)}</div><small class="form-hint">Pilihan kedua harus berbeda dari pilihan pertama.</small><div class="program-choice-field"><span>Jalur pendaftaran *</span><div class="choice-cards">${paths.map(([path, description], index) => `<label class="choice-card ${a.path === path ? "selected" : ""}"><input type="radio" name="path" value="${path}" ${index === 0 ? "required" : ""} ${a.path === path ? "checked" : ""}> <strong>Jalur ${path}</strong><small>${description}</small></label>`).join("")}</div></div>`;
  return biodataSectionForm("Pilihan Program Studi & Jalur", "Tentukan program studi utama, pilihan kedua, dan jalur seleksimu.", fields);
}

function updateSecondProgramChoices() {
  const firstChoice = $("#biodataForm [name='studyChoice']")?.value;
  const secondChoice = $("#biodataForm [name='secondChoice']");
  if (!secondChoice) return;

  for (const option of secondChoice.options) {
    option.disabled = Boolean(firstChoice && option.value === firstChoice);
  }
  if (firstChoice && secondChoice.value === firstChoice) secondChoice.value = "";
}

function renderBiodataContent(section, a) {
  const details = a.biodataDetails;
  const personal = details.personal;
  if (section === "personal") {
    const fields = `<div class="field-grid">
      ${biodataField("Nama lengkap", "name", a.name, { required: true })}
      ${biodataField("Tempat lahir", "birthPlace", a.birthPlace, { required: true })}
      ${biodataDateField("Tanggal lahir", a.birthDate)}
      ${biodataField("Alamat (Jalan/Desa)", "address", a.address, { required: true })}
      ${biodataField("RT", "rt", personal.rt, { required: true })}
      ${biodataField("RW", "rw", personal.rw, { required: true })}
      ${biodataField("Kelurahan", "village", personal.village, { required: true })}
      ${biodataField("Kecamatan", "district", personal.district, { required: true })}
      ${biodataField("Kode Pos", "postalCode", personal.postalCode, { required: true, maxLength: 5 })}
      ${biodataField("Nama Ibu/Wali", "guardianName", personal.guardianName, { required: true })}
      ${biodataField("Email", "email", a.email, { type: "email", required: true })}
      ${biodataField("Nomor Handphone", "phone", a.phone, { type: "tel", required: true })}
      ${biodataField("Jenis Identitas", "identityType", personal.identityType, { type: "select", required: true, options: ["KTP", "KIA", "Paspor", "Lainnya"] })}
      ${biodataField("Nomor Identitas", "identityNumber", personal.identityNumber, { required: true, maxLength: 20 })}
      ${biodataField("Kewarganegaraan", "citizenship", personal.citizenship, { type: "select", required: true, options: ["WNI", "WNA"] })}
      ${biodataField("Sumber Dana Kuliah", "fundingSource", personal.fundingSource, { type: "select", required: true, options: ["Orang Tua", "Wali", "Beasiswa", "Mandiri", "Lainnya"] })}
      ${biodataField("Tuliskan Pemberi Dana Lainnya", "otherFundingSource", personal.otherFundingSource, { required: personal.fundingSource === "Lainnya" })}
      ${biodataField("Jenis Kelamin", "gender", a.gender, { type: "select", required: true, options: ["Laki-laki", "Perempuan"] })}
      ${biodataField("Agama", "religion", personal.religion, { type: "select", required: true, options: ["Islam", "Kristen Protestan", "Katolik", "Hindu", "Buddha", "Konghucu", "Lainnya"] })}
      ${biodataField("Golongan Darah", "bloodType", personal.bloodType, { type: "select", required: true, options: ["A", "B", "AB", "O", "Tidak tahu"] })}
      ${biodataField("Nomor KIS/BPJS", "insuranceNumber", personal.insuranceNumber, { required: true })}
      ${biodataField("NISN", "nisn", personal.nisn, { required: true, maxLength: 10 })}
      ${biodataField("Penyandang Disabilitas?", "disability", personal.disability, { type: "select", required: true, options: ["Tidak", "Ya"] })}
      ${biodataField("Pekerjaan Pribadi", "personalOccupation", personal.personalOccupation)}
    </div>`;
    return biodataSectionForm("Biodata Data Calon Mahasiswa", "Lengkapi identitas dan alamat sesuai dokumen resmi.", fields);
  }
  if (section === "education") {
    return biodataSectionForm("Riwayat Pendidikan", "Isi dua riwayat pendidikan terlebih dahulu. Tambahkan baris jika masih ada riwayat lain.", renderEducationHistory(a));
  }
  if (section === "family") {
    const family = details.family;
    const fields = `<div class="field-grid">
      ${biodataField("Apakah Anda orang pertama yang menempuh kuliah di keluarga?", "family_firstGeneration", family.firstGeneration, { type: "select", required: true, options: ["Ya", "Tidak"] })}
      ${biodataField("Nama Ayah/Wali", "family_fatherName", family.fatherName, { required: true })}
      ${biodataField("Status Ayah/Wali", "family_fatherStatus", family.fatherStatus, { type: "select", required: true, options: ["Hidup", "Meninggal"] })}
      ${biodataField("Status Ibu/Wali", "family_motherStatus", family.motherStatus, { type: "select", required: true, options: ["Hidup", "Meninggal"] })}
      ${biodataField("Data Pekerjaan Ayah/Wali", "family_fatherJobCategory", family.fatherJobCategory, { type: "select", required: true, options: jobCategories })}
      ${biodataField("Data Pekerjaan Ibu/Wali", "family_motherJobCategory", family.motherJobCategory, { type: "select", required: true, options: jobCategories })}
      ${biodataField("Nama Instansi Ayah/Wali", "family_fatherInstitution", family.fatherInstitution, { required: family.fatherJobCategory && family.fatherJobCategory !== "Tidak bekerja", hidden: !family.fatherJobCategory || family.fatherJobCategory === "Tidak bekerja" })}
      ${biodataField("Nama Instansi Ibu/Wali", "family_motherInstitution", family.motherInstitution, { required: family.motherJobCategory && family.motherJobCategory !== "Tidak bekerja", hidden: !family.motherJobCategory || family.motherJobCategory === "Tidak bekerja" })}
      ${biodataField("Jenis Pekerjaan Ayah/Wali", "family_fatherJobType", family.fatherJobType, { required: family.fatherJobCategory && family.fatherJobCategory !== "Tidak bekerja", hidden: !family.fatherJobCategory || family.fatherJobCategory === "Tidak bekerja" })}
      ${biodataField("Jenis Pekerjaan Ibu/Wali", "family_motherJobType", family.motherJobType, { required: family.motherJobCategory && family.motherJobCategory !== "Tidak bekerja", hidden: !family.motherJobCategory || family.motherJobCategory === "Tidak bekerja" })}
      ${biodataField("Tingkatan Pekerjaan Ayah/Wali", "family_fatherJobLevel", family.fatherJobLevel, { required: family.fatherJobCategory && family.fatherJobCategory !== "Tidak bekerja", hidden: !family.fatherJobCategory || family.fatherJobCategory === "Tidak bekerja" })}
      ${biodataField("Tingkatan Pekerjaan Ibu/Wali", "family_motherJobLevel", family.motherJobLevel, { required: family.motherJobCategory && family.motherJobCategory !== "Tidak bekerja", hidden: !family.motherJobCategory || family.motherJobCategory === "Tidak bekerja" })}
      ${biodataField("Tuliskan pekerjaan Ayah/Wali lainnya", "family_fatherOccupationDescription", family.fatherOccupationDescription, { required: family.fatherJobCategory === "Lainnya", hidden: family.fatherJobCategory !== "Lainnya" })}
      ${biodataField("Tuliskan pekerjaan Ibu/Wali lainnya", "family_motherOccupationDescription", family.motherOccupationDescription, { required: family.motherJobCategory === "Lainnya", hidden: family.motherJobCategory !== "Lainnya" })}
      ${biodataField("Nomor HP Orang Tua/Wali", "family_parentPhone", family.parentPhone, { type: "tel", required: true })}
      ${biodataField("Anda Anak ke Berapa?", "family_birthOrder", family.birthOrder, { type: "number", required: true, min: 1 })}
      ${biodataField("NIK Ayah", "family_fatherIdNumber", family.fatherIdNumber, { required: true, maxLength: 16 })}
      ${biodataField("NIK Ibu", "family_motherIdNumber", family.motherIdNumber, { required: true, maxLength: 16 })}
      ${biodataField("Nomor KK", "family_familyCardNumber", family.familyCardNumber, { required: true, maxLength: 16 })}
    </div>`;
    return biodataSectionForm("Informasi Keluarga", "Lengkapi informasi orang tua/wali dan data keluarga.", fields);
  }
  if (section === "organizations") {
    const history = details.organizations.length ? details.organizations : [createEmptyOrganizationRecord()];
    const fields = `<div class="table-wrap biodata-table-wrap"><table class="biodata-table"><thead><tr><th>No</th><th>Nama Organisasi (Opsional)</th><th>Jabatan/Peran (Opsional)</th><th>Periode (Opsional)</th><th>Keterangan (Opsional)</th><th>Aksi</th></tr></thead><tbody>${history.map((record, index) => `<tr data-organization-row="${index}"><td>${index + 1}</td><td>${biodataTableInput(`Organisasi ${index + 1} (opsional)`, `organization_${index}_name`, record.name)}</td><td>${biodataTableInput(`Jabatan organisasi ${index + 1} (opsional)`, `organization_${index}_position`, record.position)}</td><td>${biodataTableInput(`Periode organisasi ${index + 1} (opsional)`, `organization_${index}_period`, record.period)}</td><td>${biodataTableInput(`Keterangan organisasi ${index + 1} (opsional)`, `organization_${index}_description`, record.description)}</td><td>${index > 0 ? `<button type="button" class="table-action" data-action="removeOrganizationRow" data-index="${index}" aria-label="Hapus riwayat organisasi ${index + 1}">Hapus</button>` : ""}</td></tr>`).join("")}</tbody></table></div><div class="biodata-history-actions"><button type="button" class="button button-outline" data-action="addOrganizationRow">＋ Tambah riwayat organisasi</button><small>Riwayat organisasi bersifat opsional. Jika tidak ada, biarkan kosong.</small></div>`;
    return biodataSectionForm("Riwayat Organisasi", "Tambahkan organisasi yang pernah diikuti, jabatan, dan periodenya.", fields);
  }
  if (section === "choices") return renderStudyChoices(a);
  return "";
}

function renderBiodataPage(a) {
  const completion = biodataCompletion(a);
  const sections = biodataSections.map((section) => `<button type="button" class="biodata-tab${activeBiodataSection === section.id ? " active" : ""}" data-action="selectBiodataSection" data-section="${section.id}" aria-current="${activeBiodataSection === section.id ? "page" : "false"}">${section.label}</button>`).join("");
  return `${pageHeading("Langkah 1 — Biodata & Pilihan Studi", "Lengkapi biodata, riwayat pendidikan, keluarga, dan pilihan studi.")}<section class="panel-card biodata-progress-card">${progressMarkup(completion.percent, "Kelengkapan biodata")}<small>${completion.completed} dari ${completion.total} data wajib lengkap.</small></section><div class="biodata-layout"><nav class="biodata-tabs" aria-label="Bagian biodata">${sections}</nav><section class="biodata-section-content">${renderBiodataContent(activeBiodataSection, a)}</section></div>`;
}

function captureBiodataSection() {
  const form = $("#biodataForm");
  if (!form) return;
  const values = Object.fromEntries(new FormData(form).entries());
  const applicant = state.applicant;
  const details = applicant.biodataDetails;

  if (activeBiodataSection === "personal") {
    Object.assign(applicant, {
      name: values.name || "",
      birthPlace: values.birthPlace || "",
      birthDate: values.birthYear && values.birthMonth && values.birthDay
        ? `${values.birthYear}-${values.birthMonth}-${values.birthDay}`
        : "",
      address: values.address || "",
      email: values.email || "",
      phone: values.phone || "",
      gender: values.gender || ""
    });
    for (const key of Object.keys(details.personal)) {
      details.personal[key] = values[key] || "";
    }
  } else if (activeBiodataSection === "education") {
    details.educationHistory = Array.from(form.querySelectorAll("[data-education-row]"), (row) => {
      const index = Number(row.dataset.educationRow);
      return Object.fromEntries(educationFields.map((key) => [key, values[`education_${index}_${key}`] || ""]));
    });
    applicant.school = details.educationHistory[details.educationHistory.length - 1]?.institution || "";
  } else if (activeBiodataSection === "family") {
    for (const key of familyFields) {
      details.family[key] = values[`family_${key}`] || "";
    }
  } else if (activeBiodataSection === "organizations") {
    details.organizations = Array.from(form.querySelectorAll("[data-organization-row]"), (row) => {
      const index = Number(row.dataset.organizationRow);
      return {
        name: values[`organization_${index}_name`] || "",
        position: values[`organization_${index}_position`] || "",
        period: values[`organization_${index}_period`] || "",
        description: values[`organization_${index}_description`] || ""
      };
    });
  } else if (activeBiodataSection === "choices") {
    applicant.studyChoice = values.studyChoice || "";
    applicant.secondChoice = values.secondChoice || "";
    applicant.path = values.path || "";
    const ownApplicant = state.applicants.find((row) => row.number === applicant.registrationNumber);
    if (ownApplicant) {
      ownApplicant.study = applicant.studyChoice;
      ownApplicant.path = applicant.path;
    }
  }
}

async function saveBiodataAndContinue() {
  const form = $("#biodataForm");
  if (form && !form.reportValidity()) return;
  if (activeBiodataSection === "choices" && form) {
    const firstChoice = form.querySelector("[name='studyChoice']")?.value;
    const secondChoice = form.querySelector("[name='secondChoice']")?.value;
    if (firstChoice && firstChoice === secondChoice) {
      toast("Pilihan kedua harus berbeda dari pilihan pertama.");
      return;
    }
  }
  captureBiodataSection();
  const currentIndex = biodataSections.findIndex((section) => section.id === activeBiodataSection);
  const isFinalSection = currentIndex === biodataSections.length - 1;
  const completion = biodataCompletion(state.applicant);

  if (isFinalSection && completion.percent < 100) {
    save();
    renderDashboard();
    toast(`Biodata belum lengkap (${completion.percent}%). Lengkapi semua data wajib sebelum melanjutkan.`);
    return;
  }

  const previousCompletionState = state.applicant.biodataDetails.biodataCompleted;
  if (isFinalSection) state.applicant.biodataDetails.biodataCompleted = true;
  const result = await upsertProfileToSupabase(state.applicant, "applicant");
  if (!result?.data) {
    state.applicant.biodataDetails.biodataCompleted = previousCompletionState;
    toast("Biodata gagal disimpan ke Supabase. Periksa koneksi, lalu coba lagi.");
    return;
  }

  save();
  if (isFinalSection) {
    showPage("documents");
    showSaveNotice("Biodata dan pilihan studi berhasil disimpan. Berikutnya, unggah berkas.");
    return;
  }

  const nextSection = biodataSections[currentIndex + 1];
  activeBiodataSection = nextSection.id;
  renderDashboard();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showSaveNotice(`Data berhasil disimpan. Silakan lanjutkan ke ${nextSection.label}.`);
}

function applicantJourney() {
  const applicant = state.applicant;
  const biodataComplete = biodataCompletion(applicant).percent === 100;
<<<<<<< HEAD
=======
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  const choicesComplete = ["studyChoice", "secondChoice", "path"].every((key) => String(applicant[key] || "").trim());
  const requiredDocuments = ["ijazah", "identitas", "pasfoto", "rapor"];
  const missingDocuments = requiredDocuments.filter((key) => !applicant.documents?.[key]);
  const documentsComplete = missingDocuments.length === 0;
  const needsRevision = applicant.verification === "Perlu perbaikan";
  const submitted = ["Diajukan", "Menunggu verifikasi", "Perlu perbaikan", "Terverifikasi"].includes(applicant.verification);
  const verified = applicant.verification === "Terverifikasi";
  const resultAnnounced = Boolean(applicant.result && applicant.result !== "Belum diumumkan");

  let nextPage = "result";
  let nextLabel = "Pantau hasil seleksi";
  if (!biodataComplete) {
    nextPage = "biodata";
<<<<<<< HEAD
    nextLabel = "Lengkapi biodata & pilihan studi";
=======
<<<<<<< HEAD
    nextLabel = "Lengkapi biodata";
=======
    nextLabel = "Lengkapi biodata & pilihan studi";
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  } else if (!choicesComplete) {
    nextPage = "choices";
    nextLabel = "Pilih program dan jalur";
  } else if (needsRevision || !documentsComplete || !submitted) {
    nextPage = "documents";
    nextLabel = needsRevision ? "Perbaiki berkas" : documentsComplete ? "Kirim berkas untuk verifikasi" : "Lengkapi berkas";
  } else if (!verified) {
    nextPage = "verification";
    nextLabel = "Lihat status verifikasi";
  } else if (resultAnnounced) {
    nextLabel = "Lihat hasil seleksi";
  }

  const steps = [
    { title: "Buat akun", detail: "Akun pendaftaran berhasil dibuat.", page: "overview", complete: true },
<<<<<<< HEAD
=======
<<<<<<< HEAD
    { title: "Lengkapi biodata", detail: biodataComplete ? "Data wajib sudah dilengkapi." : "Isi nama, email, nomor telepon, dan jenis kelamin.", page: "biodata", complete: biodataComplete },
    { title: "Pilih program dan jalur", detail: choicesComplete ? `${applicant.studyChoice} · Jalur ${applicant.path}` : "Tentukan program studi dan jalur pendaftaran.", page: "choices", complete: choicesComplete },
=======
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
    {
      title: "Biodata & pilihan studi",
      detail: !biodataComplete
        ? "Lengkapi biodata, riwayat pendidikan, dan keluarga."
        : choicesComplete ? `${applicant.studyChoice} · Jalur ${applicant.path}` : "Tentukan program studi dan jalur pendaftaran.",
      page: !biodataComplete ? "biodata" : "choices",
      complete: biodataComplete && choicesComplete
    },
<<<<<<< HEAD
=======
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
    {
      title: "Unggah dan kirim berkas",
      detail: needsRevision
        ? `Berkas perlu diperbaiki. ${applicant.reviewNote || "Periksa catatan panitia."}`
        : documentsComplete
          ? submitted ? "Berkas sudah dikirim ke panitia." : "Berkas lengkap. Lanjutkan dengan mengirimnya."
          : `Masih perlu mengunggah: ${missingDocuments.join(", ")}.`,
      page: "documents",
      complete: documentsComplete && submitted && !needsRevision
    },
    {
      title: "Verifikasi panitia",
      detail: verified ? "Berkas sudah terverifikasi." : submitted && !needsRevision ? "Berkas diterima dan menunggu pemeriksaan panitia." : "Dimulai setelah berkas dikirim.",
      page: "verification",
      complete: verified
    },
    {
      title: "Lihat hasil seleksi",
      detail: resultAnnounced ? `Hasil seleksi: ${applicant.result}.` : "Hasil akan ditampilkan setelah diumumkan panitia.",
      page: "result",
      complete: resultAnnounced
    }
  ];

  return { steps, nextPage, nextLabel, completedCount: steps.filter((step) => step.complete).length };
}

function journeyMarkup(journey) {
  const percent = Math.round((journey.completedCount / journey.steps.length) * 100);
  return `<section class="panel-card journey-card" aria-labelledby="journeyTitle"><div class="panel-heading"><div><h3 id="journeyTitle">Alur pendaftaranmu</h3><p>Ikuti langkah berikut secara berurutan sampai hasil seleksi diumumkan.</p></div><span class="journey-count">${journey.completedCount} dari ${journey.steps.length} selesai</span></div>${progressMarkup(percent, "Progres pendaftaran")}<div class="journey-steps">${journey.steps.map((step, index) => {
    const current = step.page === journey.nextPage;
    const status = step.complete ? "Selesai" : current ? "Langkah berikutnya" : "Menunggu";
    return `<button type="button" class="journey-step${step.complete ? " complete" : ""}${current ? " current" : ""}" data-page="${step.page}" aria-current="${current ? "step" : "false"}"><span class="journey-number">${step.complete ? "✓" : index + 1}</span><span class="journey-copy"><strong>${step.title}</strong><small>${escapeHTML(step.detail)}</small></span><span class="journey-status">${status}</span></button>`;
  }).join("")}</div></section>`;
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
}

function renderApplicantSchedules() {
  const schedules = state.schedules.filter((schedule) => ["Dibuka", "Segera"].includes(schedule.status));
  const content = schedules.length
    ? schedules.map((schedule) => `<article class="applicant-schedule-item"><div><strong>${escapeHTML(schedule.title)}</strong><small>${escapeHTML(schedule.date)}</small></div><div><strong>${escapeHTML(scheduleTimeLabel(schedule))}</strong>${statusBadge(schedule.status)}</div></article>`).join("")
    : '<p class="applicant-schedule-empty">Jadwal periode berikutnya belum diumumkan.</p>';
  return `<section class="panel-card applicant-schedule-card"><div class="panel-heading"><div><h3>Jadwal penerimaan</h3><p>Tanggal dan waktu penting pendaftaran.</p></div></div><div class="applicant-schedule-list">${content}</div></section>`;
<<<<<<< HEAD
=======
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
}

function renderApplicantPage(page) {
  const a = state.applicant;
  if (page === "overview") {
    const journey = applicantJourney();
<<<<<<< HEAD
=======
<<<<<<< HEAD
    return `${pageHeading("Halo, " + escapeHTML(greetingName(a.email, a.name)) + " 👋", "Pantau perjalanan pendaftaranmu di sini.")}<div class="welcome-banner welcome-journey"><div><span>PENDAFTARAN TAHUN AKADEMIK 2026/2027</span><h2>${escapeHTML(a.registrationNumber)}</h2><p>${escapeHTML(a.studyChoice)} · Jalur ${escapeHTML(a.path)}</p></div><div class="journey-actions"><button class="button button-gold" data-page="${journey.nextPage}">${journey.nextLabel} <span>→</span></button><button class="journey-proof" data-page="proof">Lihat bukti pendaftaran</button></div></div><div class="stat-grid">${statCard("Status pendaftaran", escapeHTML(a.verification), "Status pemeriksaan berkas")}${statCard("Nomor pendaftaran", escapeHTML(a.registrationNumber), "Nomor identitas PMB")}${statCard("Pilihan program studi", escapeHTML(a.studyChoice), "Pilihan utama")}${statCard("Jalur pendaftaran", escapeHTML(a.path), "Tahun akademik 2026/27")}</div>${journeyMarkup(journey)}<section class="panel-card"><div class="panel-heading"><div><h3>Informasi penting</h3><p>Pengumuman terbaru terkait penerimaan.</p></div></div>${state.announcements.slice(0, 2).map((n) => `<div class="announcement-row"><div><strong>${escapeHTML(n.title)}</strong><p>${escapeHTML(n.date)}</p></div></div>`).join("")}</section>`;
  }
  if (page === "biodata") return `${pageHeading("Langkah 1 — Biodata diri", "Isi data wajib, simpan, lalu lanjutkan ke pilihan program studi.")}<form id="biodataForm" class="panel-card"><div class="panel-heading"><div><h3>Informasi pribadi</h3><p>Kolom bertanda * wajib diisi sebelum melanjutkan.</p></div></div><div class="field-grid">${field("Nama lengkap", "name", a.name, "text", true)}${field("Alamat email", "email", a.email, "email", true)}${field("Nomor telepon", "phone", a.phone, "tel", true)}${field("Jenis kelamin", "gender", a.gender, "select", true, ["Perempuan", "Laki-laki"])}${field("Tempat lahir", "birthPlace", a.birthPlace)}${field("Tanggal lahir", "birthDate", a.birthDate, "date")}${field("Asal sekolah", "school", a.school)}${field("Alamat domisili", "address", a.address)}</div><div class="form-actions"><button class="button button-primary">Simpan & lanjutkan <span>→</span></button></div></form>`;
  if (page === "choices") {
    const programChoiceCards = (fieldName, selectedProgram) => state.programs.map((program) => (
      `<label class="choice-card ${selectedProgram === program.name ? "selected" : ""}"><input type="radio" name="${fieldName}" value="${escapeHTML(program.name)}" required ${selectedProgram === program.name ? "checked" : ""}> <strong>${escapeHTML(program.name)}</strong><small>${escapeHTML(program.faculty)}</small></label>`
    )).join("");
    return `${pageHeading("Langkah 2 — Pilihan studi", "Pilih program utama, program alternatif, dan jalur pendaftaran.")}<form id="choicesForm"><section class="panel-card"><div class="panel-heading"><div><h3>Pilihan pertama</h3><p>Program studi prioritasmu.</p></div></div><div class="choice-cards">${programChoiceCards("studyChoice", a.studyChoice)}</div></section><section class="panel-card"><div class="panel-heading"><div><h3>Pilihan kedua</h3><p>Tambahkan program alternatif.</p></div></div><div class="choice-cards">${programChoiceCards("secondChoice", a.secondChoice)}</div></section><section class="panel-card"><div class="panel-heading"><div><h3>Jalur pendaftaran</h3><p>Pilih jalur seleksi yang ingin kamu ikuti.</p></div></div><div class="choice-cards">${["Reguler", "Prestasi", "Beasiswa"].map((path) => `<label class="choice-card ${a.path === path ? "selected" : ""}"><input type="radio" name="path" value="${path}" ${a.path === path ? "checked" : ""}> <strong>Jalur ${path}</strong><small>${path === "Reguler" ? "Seleksi tes akademik" : path === "Prestasi" ? "Seleksi portofolio" : "Beasiswa pendidikan"}</small></label>`).join("")}</div><div class="form-actions"><button class="button button-primary">Simpan & lanjutkan <span>→</span></button></div></section></form>`;
  }
  if (page === "documents") return `${pageHeading("Langkah 3 — Berkas pendaftaran", "Unggah semua dokumen, lalu kirim agar dapat diperiksa panitia.")}<section class="panel-card"><div class="panel-heading"><div><h3>Dokumen yang diperlukan</h3><p>Format PDF, JPG, PNG, atau WEBP · Maksimal 5 MB per file.</p></div>${progressMarkup(Math.min(100, Object.keys(a.documents).length * 25), "Kelengkapan berkas")}</div><div class="upload-grid">${[["ijazah", "Ijazah / surat keterangan lulus"], ["identitas", "Kartu identitas (KTP / KK)"], ["pasfoto", "Pas foto terbaru"], ["rapor", "Rapor semester 1–5"]].map(([key, title]) => `<label class="upload-card"><span class="upload-symbol">⇧</span><span><strong>${title}</strong><small>${a.documents[key] ? escapeHTML(a.documents[key]) : "Belum diunggah · PDF / JPG / PNG / WEBP"}</small></span><span class="upload-action">${a.documents[key] ? "Ganti berkas" : "Pilih berkas"}<input type="file" data-document="${key}" accept=".pdf,.jpg,.jpeg,.png,.webp"></span></label>`).join("")}</div><div class="form-actions"><button type="button" class="button button-outline" data-page="choices">Kembali ke pilihan</button><button class="button button-primary" data-action="submitDocuments">Kirim berkas ke panitia <span>→</span></button></div></section><div class="alert-box">Setelah dikirim, pantau status pemeriksaan di menu “Verifikasi berkas”. Jika ada revisi, catatan panitia akan muncul di sana.</div>`;
=======
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
    return `${pageHeading("Halo, " + escapeHTML(greetingName(a.email, a.name)) + " 👋", "Pantau perjalanan pendaftaranmu di sini.")}<div class="welcome-banner welcome-journey"><div><span>PENDAFTARAN TAHUN AKADEMIK 2026/2027</span><h2>${escapeHTML(a.registrationNumber)}</h2><p>${escapeHTML(a.studyChoice)} · Jalur ${escapeHTML(a.path)}</p></div><div class="journey-actions"><button class="button button-gold" data-page="${journey.nextPage}">${journey.nextLabel} <span>→</span></button><button class="journey-proof" data-page="proof">Lihat bukti pendaftaran</button></div></div><div class="stat-grid">${statCard("Status pendaftaran", escapeHTML(a.verification), "Status pemeriksaan berkas")}${statCard("Nomor pendaftaran", escapeHTML(a.registrationNumber), "Nomor identitas PMB")}${statCard("Pilihan program studi", escapeHTML(a.studyChoice), "Pilihan utama")}${statCard("Jalur pendaftaran", escapeHTML(a.path), "Tahun akademik 2026/27")}</div>${journeyMarkup(journey)}${renderApplicantSchedules()}<section class="panel-card"><div class="panel-heading"><div><h3>Informasi penting</h3><p>Pengumuman terbaru terkait penerimaan.</p></div></div>${state.announcements.slice(0, 2).map((n) => `<div class="announcement-row"><div><strong>${escapeHTML(n.title)}</strong><p>${escapeHTML(n.date)}</p></div></div>`).join("")}</section>`;
  }
  if (page === "biodata") return renderBiodataPage(a);
  if (page === "choices") return renderBiodataPage(a);
  if (page === "documents") return `${pageHeading("Langkah 2 — Berkas pendaftaran", "Unggah semua dokumen, lalu kirim agar dapat diperiksa panitia.")}<section class="panel-card"><div class="panel-heading"><div><h3>Dokumen yang diperlukan</h3><p>Format PDF, JPG, PNG, atau WEBP · Maksimal 5 MB per file.</p></div>${progressMarkup(Math.min(100, requiredDocuments.filter((key) => a.documents[key]).length * 25), "Kelengkapan berkas")}</div>${renderDocumentUploads(a)}<div class="form-actions"><button type="button" class="button button-outline" data-page="choices">Kembali ke pilihan studi</button><button class="button button-primary" data-action="submitDocuments">Kirim berkas ke panitia <span>→</span></button></div></section><div class="alert-box">Setelah dikirim, pantau status pemeriksaan di menu “Verifikasi berkas”. Jika ada revisi, catatan panitia akan muncul di sana.</div>`;
<<<<<<< HEAD
=======
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  if (page === "verification") {
    const revisionMessage = a.reviewNote ? `Catatan panitia: ${a.reviewNote}` : "Silakan perbaiki dokumen yang diminta lalu kirim kembali.";
    const verificationMessage = a.verification === "Perlu perbaikan"
      ? `${revisionMessage} Unggah dokumen yang diminta, lalu kirim ulang.`
      : a.verification === "Terverifikasi"
        ? "Panitia sudah memeriksa dan menyetujui berkasmu. Tahap verifikasi selesai."
        : a.verification === "Diajukan" || a.verification === "Menunggu verifikasi"
          ? "Pengiriman berkas selesai. Panitia sedang memeriksa dokumenmu; kamu tidak perlu mengirim ulang kecuali diminta revisi."
          : "Berkas belum dikirim. Lengkapi semua dokumen, lalu pilih “Kirim berkas ke panitia”.";
    const submissionComplete = ["Diajukan", "Menunggu verifikasi", "Terverifikasi"].includes(a.verification);
    const documents = [["Ijazah / surat keterangan lulus", "ijazah"], ["Kartu identitas", "identitas"], ["Pas foto", "pasfoto"], ["Rapor semester 1–5", "rapor"]];
<<<<<<< HEAD
    return `${pageHeading("Langkah 3 — Verifikasi berkas", "Status pemeriksaan dan catatan panitia ditampilkan di halaman ini.")}<section class="panel-card"><div class="panel-heading"><div><h3>Status pendaftaran</h3><p>Nomor pendaftaran ${escapeHTML(a.registrationNumber)}</p></div>${statusBadge(a.verification)}</div>${documents.map(([title, key]) => {
=======
<<<<<<< HEAD
    return `${pageHeading("Langkah 4 — Verifikasi berkas", "Status pemeriksaan dan catatan panitia ditampilkan di halaman ini.")}<section class="panel-card"><div class="panel-heading"><div><h3>Status pendaftaran</h3><p>Nomor pendaftaran ${escapeHTML(a.registrationNumber)}</p></div>${statusBadge(a.verification)}</div>${documents.map(([title, key]) => {
=======
    return `${pageHeading("Langkah 3 — Verifikasi berkas", "Status pemeriksaan dan catatan panitia ditampilkan di halaman ini.")}<section class="panel-card"><div class="panel-heading"><div><h3>Status pendaftaran</h3><p>Nomor pendaftaran ${escapeHTML(a.registrationNumber)}</p></div>${statusBadge(a.verification)}</div>${documents.map(([title, key]) => {
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
      const documentStatus = !a.documents[key]
        ? "Belum diunggah"
        : a.verification === "Terverifikasi"
          ? "Terverifikasi"
          : ["Diajukan", "Menunggu verifikasi", "Perlu perbaikan"].includes(a.verification)
            ? "Terkirim"
            : "Tersimpan";
      return `<div class="status-step"><span class="step-dot ${a.documents[key] ? "" : "pending"}">${a.documents[key] ? "✓" : "·"}</span><div style="flex:1"><strong>${title}</strong><small>${a.documents[key] ? escapeHTML(a.documents[key]) : "Belum diunggah"}</small></div>${statusBadge(documentStatus)}</div>`;
    }).join("")}</section>${submissionComplete ? '<div class="submission-complete">✓ Pengiriman berkas selesai</div>' : ""}<div class="alert-box">${escapeHTML(verificationMessage)}${a.verification === "Perlu perbaikan" ? ' <button class="plain-link" data-page="documents">Perbaiki berkas →</button>' : ""}</div>`;
  }
  if (page === "result") {
    const resultAnnounced = a.result && a.result !== "Belum diumumkan";
    const resultMessage = resultAnnounced
      ? "Hasil seleksi telah diumumkan. Silakan simpan informasi ini sebagai bukti."
      : "Hasil seleksi belum diumumkan. Informasi akan tampil di halaman ini setelah panitia menetapkan hasil.";
<<<<<<< HEAD
    return `${pageHeading("Hasil seleksi", "Periksa pengumuman hasil seleksi menggunakan nomor pendaftaranmu.")}<section class="panel-card"><div class="panel-heading"><div><h3>${resultAnnounced ? "Hasil seleksi tersedia" : "Menunggu pengumuman"}</h3><p>Nomor pendaftaran ${escapeHTML(a.registrationNumber)}</p></div></div><div class="welcome-banner result-banner"><div class="result-banner-copy"><span>PROGRAM STUDI PILIHAN</span><h2>${escapeHTML(a.studyChoice)}</h2><p>Jalur ${escapeHTML(a.path)} · Tahun akademik 2026/2027</p></div><div class="result-banner-status"><span>HASIL SELEKSI</span><strong>${escapeHTML(a.result || "Belum diumumkan")}</strong></div></div><p class="result-message">${resultMessage}</p></section>`;
=======
<<<<<<< HEAD
    return `${pageHeading("Hasil seleksi", "Periksa pengumuman hasil seleksi menggunakan nomor pendaftaranmu.")}<section class="panel-card"><div class="panel-heading"><div><h3>${resultAnnounced ? "Hasil seleksi tersedia" : "Menunggu pengumuman"}</h3><p>Nomor pendaftaran ${escapeHTML(a.registrationNumber)}</p></div>${statusBadge(a.result)}</div><div class="welcome-banner"><div><span>PROGRAM STUDI PILIHAN</span><h2>${escapeHTML(a.studyChoice)}</h2><p>Jalur ${escapeHTML(a.path)} · Tahun akademik 2026/2027</p></div></div><p class="result-message">${resultMessage}</p></section>`;
=======
    return `${pageHeading("Hasil seleksi", "Periksa pengumuman hasil seleksi menggunakan nomor pendaftaranmu.")}<section class="panel-card"><div class="panel-heading"><div><h3>${resultAnnounced ? "Hasil seleksi tersedia" : "Menunggu pengumuman"}</h3><p>Nomor pendaftaran ${escapeHTML(a.registrationNumber)}</p></div></div><div class="welcome-banner result-banner"><div class="result-banner-copy"><span>PROGRAM STUDI PILIHAN</span><h2>${escapeHTML(a.studyChoice)}</h2><p>Jalur ${escapeHTML(a.path)} · Tahun akademik 2026/2027</p></div><div class="result-banner-status"><span>HASIL SELEKSI</span><strong>${escapeHTML(a.result || "Belum diumumkan")}</strong></div></div><p class="result-message">${resultMessage}</p></section>`;
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  }
  if (page === "proof") return `${pageHeading("Bukti pendaftaran", "Ringkasan pendaftaranmu. Simpan bukti ini sebagai referensi.")}<section class="panel-card proof-card"><div class="panel-heading"><div><h3>UNIVERSITAS CAKRAWALA NUSANTARA</h3><p>BUKTI PENDAFTARAN MAHASISWA BARU 2026/2027</p></div><span class="brand-mark">C</span></div><div class="field-grid">${proofRow("Nomor pendaftaran", a.registrationNumber)}${proofRow("Nama lengkap", a.name)}${proofRow("Program studi", a.studyChoice)}${proofRow("Pilihan kedua", a.secondChoice)}${proofRow("Jalur pendaftaran", a.path)}${proofRow("Status pendaftaran", a.verification)}</div><div class="form-actions"><button class="button button-outline" data-action="printProof">Cetak / Simpan PDF <span>↗</span></button></div></section>`;
  return "";
}

function field(label, name, value, type = "text", required = false, options = []) {
  const control = type === "select" ? `<select name="${name}" ${required ? "required" : ""}>${options.map((option) => `<option ${value === option ? "selected" : ""}>${option}</option>`).join("")}</select>` : `<input name="${name}" type="${type}" value="${escapeHTML(value)}" ${required ? "required" : ""}>`;
  return `<div class="form-field"><label>${label}${required ? " *" : ""}</label>${control}</div>`;
}
function proofRow(label, value) {
  return `<div class="form-field"><label>${label}</label><strong>${escapeHTML(value || "—")}</strong></div>`;
}

function getApplicantActivityByDay() {
  const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return {
      date,
      key: dateKey(date),
      label: new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date),
      count: 0
    };
  });
  const countsByDate = new Map(days.map((day) => [day.key, day]));

  for (const applicant of state.applicants) {
    const createdAt = new Date(applicant.createdAt);
    if (Number.isNaN(createdAt.getTime())) continue;
    const day = countsByDate.get(dateKey(createdAt));
    if (day) day.count += 1;
  }

  return days;
}

function adminApplicantDetails(applicant) {
  const details = applicant.biodataDetails || createEmptyBiodataDetails();
  const personal = details.personal || {};
  const family = details.family || {};
  const detailField = (label, value) => `<div class="admin-profile-field"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value || "—")}</strong></div>`;
  const detailSection = (title, fields) => `<details class="admin-profile-section"><summary>${title}</summary><div class="admin-profile-grid">${fields.join("")}</div></details>`;
  const educationRows = (details.educationHistory || []).map((record, index) =>
    `<article class="admin-education-row"><strong>Pendidikan ${index + 1} · ${escapeHTML(record.level || "Jenjang belum diisi")}</strong><div class="admin-profile-grid">${detailField("Nama instansi", record.institution)}${detailField("NPSN", record.npsn)}${detailField("Status", record.status)}${detailField("Tahun lulus", record.graduationYear)}${detailField("Jurusan", record.major)}</div></article>`
  ).join("");

  return `<section class="admin-applicant-details">
    ${detailSection("Identitas dan kontak", [
      detailField("Nama lengkap", applicant.name),
      detailField("Email", applicant.email),
      detailField("Nomor ponsel", applicant.phone),
      detailField("Tempat lahir", applicant.birthPlace),
      detailField("Tanggal lahir", applicant.birthDate),
      detailField("Jenis kelamin", applicant.gender),
      detailField("Alamat", applicant.address),
      detailField("Sekolah", applicant.school),
      detailField("Pilihan program studi", applicant.study),
      detailField("Pilihan kedua", applicant.secondChoice),
      detailField("Jalur pendaftaran", applicant.path)
    ])}
    ${detailSection("Data pribadi", [
      detailField("RT / RW", [personal.rt, personal.rw].filter(Boolean).join(" / ")),
      detailField("Kelurahan / kecamatan", [personal.village, personal.district].filter(Boolean).join(" / ")),
      detailField("Kode pos", personal.postalCode),
      detailField("Nama ibu/wali", personal.guardianName),
      detailField("Jenis identitas", personal.identityType),
      detailField("Nomor identitas", personal.identityNumber),
      detailField("Kewarganegaraan", personal.citizenship),
      detailField("NISN", personal.nisn),
      detailField("Agama", personal.religion),
      detailField("Golongan darah", personal.bloodType),
      detailField("Nomor KIS/BPJS", personal.insuranceNumber),
      detailField("Disabilitas", personal.disability),
      detailField("Sumber dana", personal.fundingSource),
      detailField("Sumber dana lainnya", personal.otherFundingSource),
      detailField("Pekerjaan pribadi", personal.personalOccupation)
    ])}
    ${detailSection("Riwayat pendidikan", educationRows.length ? [educationRows] : ['<p class="admin-profile-empty">Belum ada riwayat pendidikan.</p>'])}
    ${detailSection("Informasi keluarga", [
      detailField("Nama ayah/wali", family.fatherName),
      detailField("Status ayah/wali", family.fatherStatus),
      detailField("Status ibu/wali", family.motherStatus),
      detailField("Mahasiswa pertama di keluarga", family.firstGeneration),
      detailField("Pekerjaan ayah/wali", family.fatherJobCategory),
      detailField("Instansi ayah/wali", family.fatherInstitution),
      detailField("Jenis pekerjaan ayah/wali", family.fatherJobType),
      detailField("Tingkat pekerjaan ayah/wali", family.fatherJobLevel),
      detailField("Pekerjaan ibu/wali", family.motherJobCategory),
      detailField("Instansi ibu/wali", family.motherInstitution),
      detailField("Jenis pekerjaan ibu/wali", family.motherJobType),
      detailField("Tingkat pekerjaan ibu/wali", family.motherJobLevel),
      detailField("Nomor ponsel orang tua/wali", family.parentPhone),
      detailField("Urutan anak", family.birthOrder),
      detailField("Deskripsi pekerjaan ayah/wali", family.fatherOccupationDescription),
      detailField("Deskripsi pekerjaan ibu/wali", family.motherOccupationDescription),
      detailField("Nomor identitas ayah/wali", family.fatherIdNumber),
      detailField("Nomor identitas ibu/wali", family.motherIdNumber),
      detailField("Nomor kartu keluarga", family.familyCardNumber)
    ])}
    ${detailSection("Riwayat organisasi", (details.organizations || []).length
      ? details.organizations.map((organization, index) => `<article class="admin-education-row"><strong>Organisasi ${index + 1} · ${escapeHTML(organization.name || "Nama belum diisi")}</strong><div class="admin-profile-grid">${detailField("Jabatan", organization.position)}${detailField("Periode", organization.period)}${detailField("Deskripsi", organization.description)}</div></article>`)
      : ['<p class="admin-profile-empty">Tidak ada riwayat organisasi.</p>'])}
  </section>`;
}

const adminSections = {
  "admin-overview": () => {
    const applicants = state.applicants;
    const counts = { verified: applicants.filter((a) => a.status === "Terverifikasi").length, pending: applicants.filter((a) => ["Draft", "Diajukan", "Menunggu verifikasi"].includes(a.status)).length, needsFix: applicants.filter((a) => a.status === "Perlu perbaikan").length };
    const activity = getApplicantActivityByDay();
    const maximumDailyCount = Math.max(1, ...activity.map((day) => day.count));
    return `${pageHeading("Ringkasan penerimaan", "Pantau aktivitas pendaftaran mahasiswa baru.")}<div class="stat-grid">${statCard("Total pendaftar", applicants.length, "Pendaftar tersimpan")}${statCard("Menunggu verifikasi", counts.pending, "Perlu ditinjau")}${statCard("Berkas terverifikasi", counts.verified, "Siap seleksi")}${statCard("Perlu perbaikan", counts.needsFix, "Tindak lanjut")}</div><div class="dashboard-columns"><section class="panel-card"><div class="panel-heading"><div><h3>Pendaftar per hari</h3><p>Pendaftar terdaftar dalam 7 hari terakhir</p></div><span class="status-badge">7 hari terakhir</span></div><div class="admin-chart">${activity.map((day) => { const height = day.count ? Math.max(14, Math.round((day.count / maximumDailyCount) * 90)) : 0; return `<div class="chart-column"><i title="${day.count} pendaftar" aria-label="${day.count} pendaftar" style="height:${height}px;min-height:${height ? 8 : 0}px"></i><small>${escapeHTML(day.label)}</small></div>`; }).join("")}</div></section><section class="panel-card"><div class="panel-heading"><div><h3>Peminat per program studi</h3><p>Dibanding kuota penerimaan</p></div></div>${state.programs.slice(0, 5).map((p) => { const interest = applicants.filter((applicant) => applicant.study === p.name).length; const percentage = Math.min(100, (interest / Math.max(1, Number(p.quota))) * 100); return `<div class="quota-row"><span class="quota-name">${escapeHTML(p.name)}</span><span class="quota-track"><i style="width:${Math.max(percentage, interest ? 4 : 0)}%"></i></span><span class="quota-count">${interest}/${escapeHTML(p.quota)}</span></div>`; }).join("")}</section></div><section class="panel-card"><div class="panel-heading"><h3>Pendaftar terbaru</h3><button class="plain-link" data-page="applicants">Lihat semua →</button></div>${renderApplicantTable(state.applicants.slice(0, 4), false)}</section>`;
  },
  applicants: () => `${pageHeading("Data pendaftar", "Kelola dan pantau seluruh data calon mahasiswa.")}<section class="panel-card"><div class="search-row"><input class="search-input" id="applicantSearch" placeholder="Cari nama atau nomor pendaftaran"><select class="select-small" id="statusFilter"><option value="">Semua status</option><option>Draft</option><option>Diajukan</option><option>Menunggu verifikasi</option><option>Terverifikasi</option><option>Perlu perbaikan</option></select><button class="button button-outline" data-action="exportApplicants">Ekspor CSV ↓</button></div><div id="applicantTable">${renderApplicantTable(state.applicants, true)}</div></section>`,
  "verification-admin": () => `${pageHeading("Pemeriksaan berkas", "Tinjau dan perbarui status verifikasi calon mahasiswa.")}<section class="panel-card"><div class="panel-heading"><div><h3>Antrian verifikasi</h3><p>${state.applicants.filter((a) => a.status !== "Terverifikasi").length} pendaftar menunggu pemeriksaan</p></div><select class="select-small" id="verificationFilter"><option value="">Semua status</option><option>Draft</option><option>Diajukan</option><option>Menunggu verifikasi</option><option>Perlu perbaikan</option><option>Terverifikasi</option></select></div><div id="applicantTable">${renderApplicantTable(state.applicants, true, true)}</div></section>`,
  "results-admin": () => `${pageHeading("Hasil seleksi", "Kelola dan umumkan hasil seleksi calon mahasiswa.")}<section class="panel-card"><div class="panel-heading"><div><h3>Kelulusan pendaftar</h3><p>Hasil dapat diperbarui setelah proses seleksi selesai.</p></div></div><div class="alert-box">Catatan: pembaruan hasil seleksi tersimpan ke database jika Supabase aktif.</div>${renderResultsTable()}</section>`,
  "programs-admin": () => `${pageHeading("Program studi", "Kelola daftar program studi dan kuota penerimaan.", `<button class="button button-primary" data-action="addProgram">＋ Tambah program</button>`)}<section class="panel-card">${renderProgramsTable()}</section>`,
  "routes-admin": () => `${pageHeading("Jalur pendaftaran", "Atur pilihan jalur seleksi untuk calon mahasiswa.")}<section class="panel-card">${state.routes.map((route) => `<div class="announcement-row"><div><strong>${escapeHTML(route.name)}</strong><p>${escapeHTML(route.description)}</p>${statusBadge(route.status)}</div><button class="table-action" data-action="editRoute" data-name="${escapeHTML(route.name)}">Edit</button></div>`).join("")}</section>`,
  "schedule-admin": () => `${pageHeading("Jadwal penerimaan", "Kelola tahapan dan tanggal penting penerimaan.", `<button class="button button-primary" data-action="addSchedule">＋ Tambah jadwal</button>`)}<section class="panel-card">${renderScheduleTable()}</section>`,
  "announcements-admin": () => `${pageHeading("Pengumuman", "Kelola informasi yang tampil di halaman utama.", `<button class="button button-primary" data-action="addAnnouncement">＋ Buat pengumuman</button>`)}<section class="panel-card">${state.announcements.map((n, i) => `<div class="announcement-row"><div><small>${escapeHTML(n.date)}</small><strong style="display:block;margin-top:7px">${escapeHTML(n.title)}</strong><p>${escapeHTML(n.body)}</p></div><button class="table-action" data-action="deleteAnnouncement" data-index="${i}">Hapus</button></div>`).join("")}</section>`
};

function renderAdminPage(page) { return adminSections[page] ? adminSections[page]() : adminSections["admin-overview"](); }
function renderApplicantTable(rows, showAction, verificationOnly = false) {
  const emptyRow = `<tr><td colspan="${showAction ? 5 : 4}">Belum ada pendaftar yang terdaftar.</td></tr>`;
  return `<div class="table-wrap"><table><thead><tr><th>Nomor / Nama</th><th>Program studi</th><th>Jalur</th><th>Status</th>${showAction ? "<th>Aksi</th>" : ""}</tr></thead><tbody>${rows.length ? rows.map((a) => `<tr data-status="${escapeHTML(a.status)}"><td><strong>${escapeHTML(a.number)}</strong><br>${escapeHTML(a.name)}</td><td>${escapeHTML(a.study)}</td><td>${escapeHTML(a.path)}</td><td>${statusBadge(a.status)}</td>${showAction ? `<td><button class="table-action" data-action="${verificationOnly ? "reviewApplicant" : "editApplicant"}" data-number="${escapeHTML(a.number)}">${verificationOnly ? "Tinjau" : "Detail →"}</button></td>` : ""}</tr>`).join("") : emptyRow}</tbody></table></div>`;
}
function renderResultsTable() {
  const rows = state.applicants.map((a) => `<tr><td><strong>${escapeHTML(a.number)}</strong><br>${escapeHTML(a.name)}</td><td>${escapeHTML(a.study)}</td><td>${statusBadge(a.result || "Belum diumumkan")}</td><td><select class="select-small result-select" data-number="${escapeHTML(a.number)}">${["Belum diumumkan", "Lulus", "Tidak lulus"].map((result) => `<option ${result === (a.result || "Belum diumumkan") ? "selected" : ""}>${result}</option>`).join("")}</select></td></tr>`).join("");
  return `<div class="table-wrap"><table><thead><tr><th>Nama pendaftar</th><th>Program studi</th><th>Status seleksi</th><th>Perbarui hasil</th></tr></thead><tbody>${rows || '<tr><td colspan="4">Belum ada pendaftar yang terdaftar.</td></tr>'}</tbody></table></div>`;
}
function renderProgramsTable() {
  return `<div class="table-wrap"><table><thead><tr><th>Program studi</th><th>Fakultas</th><th>Kuota</th><th>Aksi</th></tr></thead><tbody>${state.programs.map((p, i) => `<tr><td><strong>${escapeHTML(p.name)}</strong></td><td>${escapeHTML(p.faculty)}</td><td>${escapeHTML(p.quota)}</td><td><button class="table-action" data-action="deleteProgram" data-index="${i}">Hapus</button></td></tr>`).join("")}</tbody></table></div>`;
}
function renderScheduleTable() {
  const rows = state.schedules.map((schedule, index) => `<tr><td>${escapeHTML(schedule.date)}</td><td>${escapeHTML(scheduleTimeLabel(schedule))}</td><td><strong>${escapeHTML(schedule.title)}</strong></td><td>${statusBadge(schedule.status)}</td><td><button class="table-action" data-action="deleteSchedule" data-index="${index}">Hapus</button></td></tr>`).join("");
  return `<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Waktu</th><th>Kegiatan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${rows || '<tr><td colspan="5">Belum ada jadwal penerimaan.</td></tr>'}</tbody></table></div>`;
}

function loginChoiceModal(requiredAuth = false) {
  setAddressBarPath("/login");
  if (requiredAuth) $("#headerActions")?.classList.add("hidden");
  const closeButton = requiredAuth ? "" : '<button type="button" class="modal-close" data-action="closeModal" aria-label="Tutup">×</button>';
  setModalMarkup(`<div class="modal-backdrop"><section class="modal login-choice" data-required-auth="${requiredAuth}" role="dialog" aria-modal="true" aria-labelledby="loginChoiceTitle"><div class="modal-top"><h2 id="loginChoiceTitle">Masuk ke Portal PMB</h2>${closeButton}</div><p>Pilih jenis akun untuk melanjutkan.</p><div class="login-choice-actions"><button type="button" class="button button-outline" data-action="chooseApplicantLogin">Masuk sebagai Mahasiswa/Pendaftar</button><div class="login-choice-divider" aria-hidden="true"><span>atau</span></div><button type="button" class="button button-outline" data-action="chooseAdminLogin">Masuk sebagai Admin</button></div></section></div>`);
}

function setModalMarkup(markup) {
  $("#modalRoot").innerHTML = markup;
  document.body.classList.toggle("modal-open", Boolean(markup));
}

function openModal(title, description, fields, submitLabel, onSubmit, { requiredAuth = false, accountSwitch = "" } = {}) {
  if (requiredAuth) $("#headerActions")?.classList.add("hidden");
  const closeButton = requiredAuth ? "" : '<button type="button" class="modal-close" data-action="closeModal">×</button>';
  setModalMarkup(`<div class="modal-backdrop"><form class="modal" id="modalForm" data-required-auth="${requiredAuth}"><div class="modal-top"><h2>${title}</h2>${closeButton}</div><p>${description}</p>${fields}${accountSwitch}<button class="button button-primary">${submitLabel}</button></form></div>`);
  $("#modalForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      await onSubmit(data);
      if ($("#modalForm") === form) setModalMarkup("");
    } catch (error) {
      const message = error.message || "Terjadi kesalahan. Silakan coba lagi.";
      if (error.code === "weak_password") {
        const reasons = Array.isArray(error.reasons) ? error.reasons : [];
        if (reasons.includes("pwned")) {
          toast("Kata sandi ini terdeteksi tidak aman. Pilih kata sandi lain yang belum pernah digunakan.");
        } else if (reasons.includes("length")) {
          toast("Supabase menolak panjang kata sandi ini. Jika sudah 8 karakter atau lebih, admin perlu menurunkan batas minimum di pengaturan Auth Supabase.");
        } else if (reasons.includes("characters")) {
          toast("Kata sandi belum memenuhi aturan karakter di Supabase. Admin perlu memeriksa Authentication → Settings → Password.");
        } else {
          toast("Supabase menolak kata sandi ini. Coba kata sandi lain; jika tetap gagal, admin perlu memeriksa aturan kata sandi pada pengaturan Auth Supabase.");
        }
      } else if (/password.*(at least|minimum|shorter than)|signup requires a valid password/i.test(message)) {
        toast("Supabase menolak kata sandi ini. Aplikasi meminta minimal 8 karakter; jika sandi sudah 8 karakter atau lebih, admin perlu memeriksa batas minimum di pengaturan Auth Supabase.");
      } else if (/Database error saving new user/i.test(message)) {
        toast("Supabase gagal membuat akun. Minta admin memeriksa Supabase Auth Logs dan trigger database.");
      } else if (/email rate limit exceeded|rate limit/i.test(message)) {
        toast("Batas pengiriman email tercapai. Tunggu beberapa saat sebelum meminta tautan reset lagi.");
      } else if (/invalid login credentials/i.test(message)) {
        toast("Email atau kata sandi tidak cocok. Gunakan email yang sama saat mendaftar; jika lupa kata sandi, pilih “Lupa kata sandi?”. Jika belum punya akun, pilih “Daftar sekarang”.");
      } else {
        toast(message);
      }
    }
  });
}

function dismissOptionalModal() {
  if ($("#modalRoot [data-required-auth]")?.dataset.requiredAuth === "true") return;
  setModalMarkup("");
  if (window.location.pathname === "/login") syncUrlForHome();
}

function passwordInputMarkup(id, label, autocomplete, withHint = false) {
  const passwordRequirements = 'minlength="8" aria-describedby="passwordHint"';
  return `<div class="form-field"><label for="${id}">${label}</label><div class="password-input-wrap"><input id="${id}" name="${id}" type="password" required ${withHint ? passwordRequirements : ""} autocomplete="${autocomplete}" placeholder="${withHint ? "Minimal 8 karakter" : "Masukkan kata sandi"}"><button class="password-toggle" type="button" data-action="togglePassword" aria-label="Tampilkan kata sandi" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle><path class="password-eye-slash" d="m4 4 16 16"></path></svg></button></div>${withHint ? '<small id="passwordHint">Minimal 8 karakter. Huruf besar, angka, dan simbol tidak diwajibkan.</small>' : ""}</div>`;
}

function requestPasswordReset(email = "") {
  openModal(
    "Reset kata sandi",
    "Masukkan email akunmu. Kami akan mengirim tautan untuk membuat kata sandi baru.",
    `<div class="form-field"><label for="resetEmail">Alamat email</label><input id="resetEmail" name="email" type="email" value="${escapeHTML(email)}" required autocomplete="email" placeholder="nama@email.com"></div>`,
    "Kirim tautan reset",
    async (data) => {
      if (!supabaseClient) throw new Error("Supabase belum dikonfigurasi.");
      const { error } = await supabaseClient.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${window.location.origin}/login?mode=recovery`
      });
      if (error) throw error;
      setModalMarkup("");
      toast("Jika email terdaftar, tautan reset akan segera dikirim. Periksa juga folder spam.");
    }
  );
}

function showPasswordRecoveryForm() {
  if (passwordRecoveryFormShown) return;
  passwordRecoveryFormShown = true;
  openModal(
    "Buat kata sandi baru",
    "Masukkan kata sandi baru untuk akun PMB-mu.",
    `${passwordInputMarkup("newPassword", "Kata sandi baru", "new-password", true)}<div class="form-field"><label for="confirmPassword">Ulangi kata sandi baru</label><input id="confirmPassword" name="confirmPassword" type="password" required minlength="8" autocomplete="new-password" placeholder="Ulangi kata sandi baru"></div>`,
    "Simpan kata sandi baru",
    async (data) => {
      if (data.newPassword !== data.confirmPassword) {
        throw new Error("Kedua kata sandi tidak sama.");
      }
      const { error } = await supabaseClient.auth.updateUser({ password: data.newPassword });
      if (error) throw error;
      const { error: signOutError } = await supabaseClient.auth.signOut();
      if (signOutError) throw signOutError;
      window.history.replaceState({}, "", "/login");
      passwordRecoveryFormShown = false;
      loginModal(false, "applicant");
      toast("Kata sandi berhasil diubah. Silakan masuk dengan kata sandi baru.");
    }
  );
}

async function createApplicantProfile(user, fullName) {
  const { data: registrationNumber, error: numberError } = await supabaseClient.rpc("next_pmb_registration_number");
  if (numberError) throw numberError;

  state.applicant = {
    ...structuredClone(initialState.applicant),
    id: user.id,
    id: user.id,
    name: fullName || user.email || "Calon Mahasiswa",
    email: user.email || "",
    phone: "",
    birthPlace: "",
    birthDate: "",
    gender: "",
    address: "",
    school: "",
    registrationNumber,
    studyChoice: state.programs[0]?.name || "",
    secondChoice: state.programs[1]?.name || "",
    path: state.routes[0]?.name || "Reguler",
    documents: {},
    verification: "Draft",
    result: "Belum diumumkan"
  };
  const profileResult = await upsertProfileToSupabase(state.applicant, "applicant", user.id);
  if (profileResult?.error || !profileResult?.data) {
    throw new Error("Akun masuk, tetapi profil pendaftaran gagal disimpan. Hubungi panitia.");
  }
  state.applicants.push({
    number: registrationNumber,
    name: state.applicant.name,
    study: state.applicant.studyChoice,
    secondChoice: state.applicant.secondChoice,
    path: state.applicant.path,
    status: state.applicant.verification,
    result: state.applicant.result,
    documents: {},
    email: state.applicant.email,
    phone: state.applicant.phone,
    createdAt: new Date().toISOString(),
    biodataDetails: state.applicant.biodataDetails
  });
}

function loginModal(register = false, defaultRole = state.role || "applicant", requiredAuth = false) {
  syncUrlForRole(defaultRole);
  const fields = `${register ? '<div class="form-field"><label>Nama lengkap</label><input name="name" required placeholder="Nama sesuai identitas"></div>' : ""}<div class="form-field"><label>Alamat email</label><input name="email" type="email" required placeholder="nama@email.com"></div>${passwordInputMarkup("loginPassword", "Kata sandi", register ? "new-password" : "current-password", register)}${register ? "" : `<input type="hidden" name="role" value="${escapeHTML(defaultRole)}"><div class="forgot-password-row"><button type="button" class="forgot-password-link" data-action="forgotPassword">Lupa kata sandi?</button></div>`}`;
  const accountSwitch = defaultRole === "admin"
    ? `<p class="account-switch"><button type="button" class="forgot-password-link" data-action="switchToApplicantLogin">Masuk sebagai pendaftar</button></p>`
    : `${register ? `<p class="account-switch">Sudah punya akun? <button type="button" class="forgot-password-link" data-action="switchToLogin">Masuk</button></p>` : `<p class="account-switch">Belum punya akun? <button type="button" class="forgot-password-link" data-action="switchToRegister">Daftar sekarang</button></p><p class="account-switch"><button type="button" class="forgot-password-link" data-action="switchToAdminLogin">Masuk sebagai admin</button></p>`}`;

  openModal(
    register ? "Buat akun PMB" : defaultRole === "admin" ? "Masuk sebagai Admin" : "Masuk sebagai Pendaftar",
    register
      ? "Daftar dan mulai langkah pertamamu bersama Cakrawala."
      : defaultRole === "admin"
        ? "Login khusus untuk akun panitia yang sudah diberi akses admin."
        : "Masuk untuk melanjutkan proses pendaftaran.",
    fields,
    register ? "Buat akun & lanjutkan →" : defaultRole === "admin" ? "Masuk ke dashboard admin →" : "Masuk ke portal →",
    async (data) => {
      if (!supabaseClient) throw new Error("Supabase belum dikonfigurasi. Admin perlu mengatur NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      let user;
      let profile = null;
      if (register) {
        const { data: signUpData, error: signUpError } = await supabaseClient.auth.signUp({
          email: data.email,
          password: data.loginPassword,
          options: { data: { full_name: data.name || "", role: "applicant" } }
        });
        if (signUpError) throw signUpError;
        if (!signUpData.user || !signUpData.session) {
          loginModal(false, "applicant", requiredAuth);
          toast("Akun berhasil didaftarkan. Konfirmasi emailmu, lalu masuk dengan akun tersebut.");
          return;
        }
        user = signUpData.user;
        data.role = "applicant";
      } else {
        const { data: signInData, error: signInError } = await supabaseClient.auth.signInWithPassword({
          email: data.email,
          password: data.loginPassword
        });
        if (signInError) throw signInError;
        user = signInData.user;
        const { data: profileData, error: profileError } = await supabaseClient
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        profile = profileData;
        if (profile && profile.role !== data.role) throw new Error("Akun ini tidak memiliki akses untuk peran tersebut.");
        if (!profile && data.role === "admin") throw new Error("Akun ini belum diberi akses panitia oleh administrator.");
      }

      state.role = data.role;
      setAuthenticatedNavigation(true);
      syncUrlForRole(state.role);

      if (data.role === "applicant") {
        if (!profile) {
          await createApplicantProfile(user, user.user_metadata?.full_name);
        } else {
          state.applicant = mapRowToApplicant(profile);
        }
      }

      await syncProfilesFromSupabase();
      await syncPortalContentFromSupabase();
      save();
      showPage(data.role === "admin" ? "admin-overview" : "overview");
      toast(register ? `Akun berhasil dibuat. Nomor pendaftaran ${state.applicant.registrationNumber}.` : "Berhasil masuk ke portal PMB.");
    },
    { requiredAuth, accountSwitch }
  );
}

function notificationsMarkup() {
  const applicant = state.applicant;
  let statusNotification;

  if (state.role === "admin") {
    const waiting = state.applicants.filter((item) => ["Diajukan", "Menunggu verifikasi"].includes(item.status)).length;
    statusNotification = waiting
      ? { title: `${waiting} pendaftar menunggu verifikasi`, detail: "Periksa berkas yang sudah dikirim pendaftar.", page: "verification-admin" }
      : { title: "Tidak ada berkas yang menunggu", detail: "Antrian verifikasi sudah diperiksa.", page: "verification-admin" };
  } else if (applicant.verification === "Perlu perbaikan") {
    statusNotification = { title: "Berkas perlu diperbaiki", detail: applicant.reviewNote || "Periksa catatan panitia dan kirim ulang berkas.", page: "documents" };
  } else if (applicant.result && applicant.result !== "Belum diumumkan") {
    statusNotification = { title: "Hasil seleksi tersedia", detail: `Hasil seleksi: ${applicant.result}.`, page: "result" };
  } else if (applicant.verification === "Terverifikasi") {
    statusNotification = { title: "Berkas sudah terverifikasi", detail: "Pantau halaman hasil seleksi untuk pengumuman.", page: "result" };
  } else if (["Diajukan", "Menunggu verifikasi"].includes(applicant.verification)) {
    statusNotification = { title: "Berkas sedang diperiksa", detail: "Panitia sedang memeriksa dokumen pendaftaranmu.", page: "verification" };
  } else {
    statusNotification = { title: "Pendaftaran belum dikirim", detail: "Lanjutkan pengisian biodata, pilihan studi, dan berkas.", page: "overview" };
  }

  const announcements = state.announcements.slice(0, 3);
  return `<div class="notification-heading"><div><h2 id="notificationsTitle">Notifikasi</h2><p>Informasi terbaru untuk akunmu</p></div><button type="button" class="notification-close" data-action="closeNotifications" aria-label="Tutup notifikasi">×</button></div><button type="button" class="notification-entry" data-page="${statusNotification.page}"><span class="notification-symbol">!</span><span><strong>${escapeHTML(statusNotification.title)}</strong><small>${escapeHTML(statusNotification.detail)}</small></span><b>→</b></button><div class="notification-announcements"><h3>Pengumuman terbaru</h3>${announcements.length ? announcements.map((item) => `<article><small>${escapeHTML(item.date)}</small><strong>${escapeHTML(item.title)}</strong><p>${escapeHTML(item.body)}</p></article>`).join("") : '<p class="notification-empty">Belum ada pengumuman.</p>'}</div>`;
}

function closeNotifications() {
  const panel = $("#notificationsPanel");
  const button = $("#notificationsButton");
  if (!panel || !button) return;
  panel.classList.add("hidden");
  button.setAttribute("aria-expanded", "false");
}

async function handleAction(button) {
  const { action, number, index, name } = button.dataset;
<<<<<<< HEAD
=======
<<<<<<< HEAD
=======
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  if (action === "addOrganizationRow") {
    captureBiodataSection();
    state.applicant.biodataDetails.organizations.push(createEmptyOrganizationRecord());
    save();
    renderDashboard();
    return;
  }
  if (action === "removeOrganizationRow") {
    captureBiodataSection();
    const rowIndex = Number(index);
    const history = state.applicant.biodataDetails.organizations;
    if (!Number.isInteger(rowIndex) || rowIndex < 1 || rowIndex >= history.length) return;
    history.splice(rowIndex, 1);
    save();
    renderDashboard();
    return;
  }
  if (action === "addEducationRow") {
    captureBiodataSection();
    state.applicant.biodataDetails.educationHistory.push(createEmptyEducationRecord());
    save();
    renderDashboard();
    return;
  }
  if (action === "removeEducationRow") {
    captureBiodataSection();
    const rowIndex = Number(index);
    const history = state.applicant.biodataDetails.educationHistory;
    if (!Number.isInteger(rowIndex) || rowIndex < 2 || rowIndex >= history.length) return;
    history.splice(rowIndex, 1);
    state.applicant.school = history[history.length - 1]?.institution || "";
    save();
    renderDashboard();
    return;
  }
  if (action === "selectBiodataSection") {
    const section = button.dataset.section;
    if (!biodataSections.some((item) => item.id === section)) return;
    captureBiodataSection();
    save();
    activeBiodataSection = section;
    renderDashboard();
    return;
  }
  if (action === "saveBiodataContinue") {
    await saveBiodataAndContinue();
    return;
  }
<<<<<<< HEAD
=======
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  if (action === "toggleNotifications") {
    const panel = $("#notificationsPanel");
    const button = $("#notificationsButton");
    if (panel && button) {
      const opening = panel.classList.contains("hidden");
      if (opening) panel.innerHTML = notificationsMarkup();
      panel.classList.toggle("hidden", !opening);
      button.setAttribute("aria-expanded", String(opening));
    }
  }
  if (action === "closeNotifications") closeNotifications();
  if (action === "home") {
    syncUrlForHome();
    showPublicPage();
  }
  if (action === "dashboard") {
    const targetPath = state.role === "admin" ? "/admin" : "/login";
    window.history.pushState({ path: targetPath }, "", targetPath);
    showPage(state.role === "admin" ? "admin-overview" : "overview");
  }
  if (action === "logout") {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
    state.role = "applicant";
    save();
    window.history.replaceState({ path: "/login" }, "", "/login");
    await applyRouteFromUrl();
    toast("Anda berhasil keluar.");
  }
  if (action === "login") loginChoiceModal();
  if (action === "register") loginModal(true, "applicant");
  if (action === "switchToRegister") loginModal(true, "applicant", $("#modalForm")?.dataset.requiredAuth === "true");
  if (action === "switchToLogin") loginModal(false, "applicant", $("#modalForm")?.dataset.requiredAuth === "true");
  if (action === "switchToAdminLogin") loginModal(false, "admin", $("#modalForm")?.dataset.requiredAuth === "true");
  if (action === "switchToApplicantLogin") loginModal(false, "applicant", $("#modalForm")?.dataset.requiredAuth === "true");
  if (action === "chooseApplicantLogin") loginModal(false, "applicant", $("#modalRoot [data-required-auth]")?.dataset.requiredAuth === "true");
  if (action === "chooseAdminLogin") loginModal(false, "admin", $("#modalRoot [data-required-auth]")?.dataset.requiredAuth === "true");
  if (action === "forgotPassword") {
    const email = $("#modalForm input[name='email']")?.value || "";
    requestPasswordReset(email);
  }
  if (action === "closeModal") dismissOptionalModal();
  if (action === "togglePassword") {
    const input = button.closest(".password-input-wrap").querySelector("input");
    const visible = input.type === "password";
    input.type = visible ? "text" : "password";
    button.setAttribute("aria-pressed", String(visible));
    button.setAttribute("aria-label", visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
  }
  if (action === "viewDocument") {
    const documentTab = window.open("about:blank", "_blank");
    try {
      const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) throw new Error("Silakan masuk kembali untuk melihat dokumen.");
      const response = await fetch(`/api/dokumen?key=${encodeURIComponent(button.dataset.key)}`, {
        headers: { Authorization: `Bearer ${sessionData.session.access_token}` }
      });
      const result = await response.json();
      if (!response.ok || !result.url) {
        throw new Error(result.error || "Dokumen tidak dapat dibuka.");
      }
      if (documentTab) {
        documentTab.opener = null;
        documentTab.location.href = result.url;
      } else {
        window.location.href = result.url;
      }
    } catch (error) {
      documentTab?.close();
      throw error;
    }
  }
  if (action === "submitDocuments") {
    const requiredDocuments = ["ijazah", "identitas", "pasfoto", "rapor"];
    const missingDocuments = requiredDocuments.filter((key) => !state.applicant.documents[key]);
    if (missingDocuments.length) return toast(`Lengkapi ${missingDocuments.length} berkas yang masih belum diunggah.`);
<<<<<<< HEAD
=======
<<<<<<< HEAD
    const previousVerification = state.applicant.verification;
    const previousReviewNote = state.applicant.reviewNote;
=======
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
    const completion = biodataCompletion(state.applicant);
    if (completion.percent < 100) {
      activeBiodataSection = "personal";
      showPage("biodata");
      return toast("Lengkapi biodata dan riwayat pendaftaran sebelum mengirim berkas.");
    }
    if (state.applicant.studyChoice === state.applicant.secondChoice) {
      activeBiodataSection = "choices";
      showPage("biodata");
      return toast("Pilihan program studi pertama dan kedua harus berbeda.");
    }
    if (!supabaseClient) throw new Error("Supabase belum dikonfigurasi untuk mengirim pendaftaran.");

    const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) throw new Error("Silakan masuk kembali sebelum mengirim pendaftaran.");
    const response = await fetch("/api/submit-application", {
      method: "POST",
      headers: { Authorization: `Bearer ${sessionData.session.access_token}` }
    });
    const submission = await response.json();
    if (!response.ok || !submission.ok) {
      throw new Error(submission.error || "Finalisasi pendaftaran gagal.");
    }

<<<<<<< HEAD
=======
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
    state.applicant.verification = "Diajukan";
    state.applicant.reviewNote = "";
    const own = state.applicants.find((a) => a.number === state.applicant.registrationNumber);
    const previousOwnStatus = own?.status;
    const previousOwnReviewNote = own?.reviewNote;
    if (own) own.status = state.applicant.verification;
    if (own) own.reviewNote = "";
<<<<<<< HEAD
=======
<<<<<<< HEAD
    const result = await updateApplicantFieldsInSupabase(state.applicant.registrationNumber, {
      verification: state.applicant.verification,
      review_note: ""
    });
    if (result.error) {
      state.applicant.verification = previousVerification;
      state.applicant.reviewNote = previousReviewNote;
      if (own) {
        own.status = previousOwnStatus;
        own.reviewNote = previousOwnReviewNote;
      }
      renderDashboard();
      throw result.error;
    }
=======
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
    save();
    showPage("verification");
    toast("Berkas berhasil dikirim. Pantau status pemeriksaan di sini.");
  }
  if (action === "printProof") window.print();
  if (action === "reviewApplicant" || action === "editApplicant") {
    const applicant = state.applicants.find((item) => item.number === number);
    if (!applicant) return;
    const previousStatus = applicant.status;
    const previousReviewNote = applicant.reviewNote || "";
    const documentList = ["ijazah", "identitas", "pasfoto", "rapor"].map((key) => {
      const objectKey = applicant.documents?.[key];
      const isStoredDocument = typeof objectKey === "string" && objectKey.startsWith(`${applicant.number}/`);
      const safeLink = isStoredDocument
        ? `<button type="button" class="table-action" data-action="viewDocument" data-key="${escapeHTML(objectKey)}">Buka dokumen</button>`
        : escapeHTML(objectKey || "Belum diunggah");
      return `<div class="status-step"><div><strong>${escapeHTML(key)}</strong><small>${safeLink}</small></div></div>`;
    }).join("");
    openModal(action === "reviewApplicant" ? "Tinjau berkas pendaftar" : "Detail pendaftar", `${applicant.number} · ${applicant.name}`, `${adminApplicantDetails(applicant)}<div class="form-field"><label>Status pendaftaran</label><select name="status"><option ${applicant.status === "Draft" ? "selected" : ""}>Draft</option><option ${applicant.status === "Diajukan" ? "selected" : ""}>Diajukan</option><option ${applicant.status === "Menunggu verifikasi" ? "selected" : ""}>Menunggu verifikasi</option><option ${applicant.status === "Terverifikasi" ? "selected" : ""}>Terverifikasi</option><option ${applicant.status === "Perlu perbaikan" ? "selected" : ""}>Perlu perbaikan</option></select></div><div class="form-field"><label>Program studi</label><input value="${escapeHTML(applicant.study)}" disabled></div><div class="form-field"><label>Berkas persyaratan</label>${documentList}</div><div class="form-field"><label>Catatan revisi untuk pendaftar</label><textarea name="review_note">${escapeHTML(applicant.reviewNote || "")}</textarea></div>`, "Simpan status", async (data) => {
      applicant.status = data.status;
      applicant.reviewNote = data.review_note;
      if (number === state.applicant.registrationNumber) {
        state.applicant.verification = data.status;
        state.applicant.reviewNote = data.review_note;
      }
      const result = await updateApplicantFieldsInSupabase(applicant.number, {
        verification: data.status,
        review_note: data.review_note
      });
      if (result.error) {
        applicant.status = previousStatus;
        applicant.reviewNote = previousReviewNote;
        if (number === state.applicant.registrationNumber) {
          state.applicant.verification = previousStatus;
          state.applicant.reviewNote = previousReviewNote;
        }
        renderDashboard();
        throw result.error;
      }
      save(); renderDashboard(); toast("Status pendaftar berhasil diperbarui.");
    });
  }
  if (action === "addProgram") openModal("Tambah program studi", "Program baru langsung tersedia pada pilihan pendaftar.", `<div class="form-field"><label>Nama program studi</label><input name="name" required></div><div class="form-field"><label>Fakultas</label><input name="faculty" required></div><div class="form-field"><label>Kuota</label><input name="quota" type="number" min="1" required></div>`, "Tambah program", async (data) => {
    state.programs.push({ name: data.name, faculty: data.faculty, quota: Number(data.quota), icon: "◇", description: `Program studi ${data.name}.` });
    save(); await persistPortalContent(); renderPublic(); renderDashboard(); toast("Program studi berhasil ditambahkan.");
  });
  if (action === "deleteProgram") {
    state.programs.splice(Number(index), 1); save(); await persistPortalContent(); renderPublic(); renderDashboard(); toast("Program studi dihapus.");
  }
  if (action === "addSchedule") openModal("Tambah jadwal", "Tambahkan tanggal dan jam tahapan penerimaan mahasiswa baru.", `<div class="form-field"><label>Tanggal</label><input name="date" required placeholder="01 Sep 2026"></div><div class="form-field"><label>Waktu (WIB)</label><input name="time" type="time" required></div><div class="form-field"><label>Nama kegiatan</label><input name="title" required></div><div class="form-field"><label>Status</label><select name="status"><option>Dibuka</option><option>Segera</option><option>Selesai</option></select></div>`, "Tambah jadwal", async (data) => {
    state.schedules.push(data); save(); await persistPortalContent(); renderPublic(); renderDashboard(); toast("Jadwal berhasil ditambahkan.");
  });
  if (action === "deleteSchedule") { state.schedules.splice(Number(index), 1); save(); await persistPortalContent(); renderPublic(); renderDashboard(); toast("Jadwal dihapus."); }
  if (action === "addAnnouncement") openModal("Buat pengumuman", "Pengumuman akan tampil pada halaman utama.", `<div class="form-field"><label>Tanggal</label><input name="date" required placeholder="04 NOV 2026"></div><div class="form-field"><label>Judul</label><input name="title" required></div><div class="form-field"><label>Isi pengumuman</label><textarea name="body" required></textarea></div>`, "Terbitkan pengumuman", async (data) => {
    state.announcements.unshift(data); save(); await persistPortalContent(); renderPublic(); renderDashboard(); toast("Pengumuman berhasil diterbitkan.");
  });
  if (action === "deleteAnnouncement") { state.announcements.splice(Number(index), 1); save(); await persistPortalContent(); renderPublic(); renderDashboard(); toast("Pengumuman dihapus."); }
  if (action === "exportApplicants") {
    const rows = [["Nomor Pendaftaran", "Nama", "Program Studi", "Jalur", "Status"], ...state.applicants.map((a) => [a.number, a.name, a.study, a.path, a.status])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "data-pendaftar-pmb.csv"; link.click(); URL.revokeObjectURL(link.href);
  }
  if (action === "editRoute") {
    const route = state.routes.find((item) => item.name === name);
    if (!route) return;
    openModal(`Jalur ${name}`, "Informasi jalur pendaftaran.", `<div class="form-field"><label>Deskripsi jalur</label><textarea name="description" required>${escapeHTML(route.description)}</textarea></div><div class="form-field"><label>Status</label><select name="status"><option ${route.status === "Aktif" ? "selected" : ""}>Aktif</option><option ${route.status === "Segera" ? "selected" : ""}>Segera</option><option ${route.status === "Ditutup" ? "selected" : ""}>Ditutup</option></select></div>`, "Simpan perubahan", async (data) => {
      route.description = data.description;
      route.status = data.status;
      save(); await persistPortalContent(); renderPublic(); renderDashboard(); toast(`Informasi jalur ${name} diperbarui.`);
    });
  }
}

document.addEventListener("click", (event) => {
  if (!event.target.closest(".notification-wrap")) closeNotifications();
  const pageControl = event.target.closest("[data-page]");
  const actionControl = event.target.closest("[data-action]");
  if (pageControl) {
    closeNotifications();
    event.preventDefault();
    const page = pageControl.dataset.page;
    if (page === "home") {
      syncUrlForHome();
    return showPublicPage();
    }
      if (page === "overview" || page === "biodata" || page === "choices" || page === "documents" || page === "verification" || page === "result" || page === "proof" || (state.role === "admin" && (page === "admin-overview" || page === "applicants" || page.endsWith("-admin")))) return showPage(page);
  }
  if (actionControl) {
    handleAction(actionControl).catch((error) => {
      toast(error.message || "Aksi gagal diproses. Silakan coba lagi.");
    });
  }
  if (event.target.classList.contains("modal-backdrop")) dismissOptionalModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeNotifications();
<<<<<<< HEAD
=======
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeNotifications();
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
});

document.addEventListener("change", async (event) => {
  if (event.target.matches("#biodataForm [name='fundingSource'], #biodataForm [name='family_fatherJobCategory'], #biodataForm [name='family_motherJobCategory']")) {
    updateConditionalBiodataFields();
  }
  if (event.target.matches("#biodataForm [name='studyChoice']")) updateSecondProgramChoices();
  if (event.target.matches("#birthMonth, #birthYear")) updateBirthDateDays();
  if (event.target.matches("[data-document]")) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast("Ukuran file maksimal 5 MB.");
      event.target.value = "";
      return;
    }

    const docType = event.target.dataset.document;
    const regNumber = state.applicant.registrationNumber || "pendaftar";
    toast(`Mengunggah ${file.name} ke R2...`);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("doc_type", docType);
      formData.append("registration_number", regNumber);

      const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) throw new Error("Silakan masuk kembali sebelum mengunggah berkas.");

      const response = await fetch("/api/upload-dokumen", {
        method: "POST",
        headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
        body: formData
      });
      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(result.error || "Gagal mengunggah dokumen.");
      }

      state.applicant.documents[docType] = result.key;
      const own = state.applicants.find((applicant) => applicant.number === regNumber);
      if (own) own.documents = { ...(own.documents || {}), [docType]: result.key };
      save();
      renderDashboard();
      toast(`${file.name} berhasil diunggah ke R2.`);
    } catch (err) {
      event.target.value = "";
      toast(err.message || "Terjadi kesalahan saat mengunggah dokumen.");
    }
  }
  if (event.target.matches(".result-select")) {
    const applicant = state.applicants.find((a) => a.number === event.target.dataset.number);
    if (applicant) {
      const result = await updateApplicantFieldsInSupabase(applicant.number, { result: event.target.value });
      if (result.error) {
        toast("Hasil seleksi gagal disimpan ke Supabase.");
        renderDashboard();
        return;
      }
      applicant.result = event.target.value;
      if (applicant.number === state.applicant.registrationNumber) state.applicant.result = event.target.value;
      save(); renderDashboard(); toast("Hasil seleksi berhasil diperbarui.");
    }
  }
  if (event.target.id === "statusFilter" || event.target.id === "verificationFilter") filterApplicants();
  if (event.target.matches('input[name="studyChoice"],input[name="secondChoice"],input[name="path"]')) event.target.closest(".choice-card").parentElement.querySelectorAll(".choice-card").forEach((card) => card.classList.toggle("selected", card.contains(event.target)));
});

document.addEventListener("submit", async (event) => {
  if (event.target.id === "biodataForm") {
    event.preventDefault();
    try {
      await saveBiodataAndContinue();
    } catch (error) {
      console.error("Biodata gagal disimpan.", error);
      toast("Biodata gagal disimpan. Periksa koneksi, lalu coba lagi.");
    }
<<<<<<< HEAD
    return;
=======
<<<<<<< HEAD
    save();
    showPage("choices");
    toast("Biodata tersimpan. Berikutnya, pilih program studi dan jalur.");
  }
  if (event.target.id === "choicesForm") {
    event.preventDefault();
    const data = new FormData(event.target);
    state.applicant.studyChoice = data.get("studyChoice") || state.applicant.studyChoice;
    state.applicant.secondChoice = data.get("secondChoice");
    state.applicant.path = data.get("path") || state.applicant.path;
    const own = state.applicants.find((a) => a.number === state.applicant.registrationNumber);
    if (own) { own.study = state.applicant.studyChoice; own.path = state.applicant.path; }

    const result = await updateApplicantFieldsInSupabase(state.applicant.registrationNumber, {
      study_choice: state.applicant.studyChoice,
      second_choice: state.applicant.secondChoice,
      path: state.applicant.path
    });
    if (result.error) {
      toast("Pilihan program studi gagal disimpan ke Supabase.");
      return;
    }
    save();
    showPage("documents");
    toast("Pilihan tersimpan. Berikutnya, unggah berkas persyaratan.");
=======
    return;
>>>>>>> 41c551c (Update proyek Web Penerimaan Mahasiswa)
>>>>>>> e71380ededca0731d715f90fa29b10eaf73f325e
  }
});

document.addEventListener("input", (event) => { if (event.target.id === "applicantSearch") filterApplicants(); });
function filterApplicants() {
  if (!["applicants", "verification-admin"].includes(state.activePage)) return;
  const query = ($("#applicantSearch")?.value || "").toLowerCase();
  const status = ($("#statusFilter")?.value || $("#verificationFilter")?.value || "");
  const rows = state.applicants.filter((a) => `${a.name} ${a.number}`.toLowerCase().includes(query) && (!status || a.status === status));
  $("#applicantTable") && ($("#applicantTable").innerHTML = renderApplicantTable(rows, true));
  if (state.activePage === "verification-admin") $("#applicantTable").innerHTML = renderApplicantTable(rows, true, true);
}

async function applyRouteFromUrl() {
  const cleanPath = window.location.pathname.replace(/\/+$/, "") || "/";
  const publicSectionId = publicPageSections[cleanPath] || null;
  setModalMarkup("");
  let session = null;
  if (supabaseClient) {
    const { data: sessionData, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    session = sessionData.session;
  }
  setAuthenticatedNavigation(Boolean(session));

  if (session) {
    try {
      await syncProfilesFromSupabase();
      await syncPortalContentFromSupabase();
      renderPublic();
      if (publicSectionId) {
        showPublicPage(publicSectionId);
        return;
      }
      const page = state.role === "admin" ? "admin-overview" : "overview";
      showPage(page);
      return;
    } catch (error) {
      console.error("Gagal memuat data akun yang sedang masuk.", error);
      toast("Sesi aktif, tetapi data akun gagal dimuat. Coba muat ulang halaman.");
      return;
    }
  }

  const isRecoveryRoute = cleanPath === "/login" && new URLSearchParams(window.location.search).get("mode") === "recovery";
  renderPublic();
  showPublicPage(publicSectionId);
  if (cleanPath === "/admin") {
    loginModal(false, "admin", true);
  } else if (isRecoveryRoute) {
    const { data: sessionData, error } = await supabaseClient.auth.getSession();
    if (error) {
      toast("Tautan reset tidak dapat diverifikasi. Minta tautan reset baru.");
    } else if (sessionData.session) {
      showPasswordRecoveryForm();
    } else {
      toast("Tautan reset sudah kedaluwarsa atau tidak valid. Minta tautan reset baru.");
      loginModal(false, "applicant", true);
    }
  }
}

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((event, session) => {
    setAuthenticatedNavigation(Boolean(session));
    if (event === "PASSWORD_RECOVERY") showPasswordRecoveryForm();
  });
}

window.addEventListener("popstate", () => {
  applyRouteFromUrl().catch((error) => {
    console.error("Gagal membuka halaman yang diminta.", error);
    toast("Halaman gagal dimuat. Coba muat ulang.");
  });
});
$("#mobileMenu").addEventListener("click", () => $("#mainNav").classList.toggle("open"));
document.addEventListener("click", (event) => {
  const link = event.target.closest("#mainNav a");
  if (!link) return;
  $("#mainNav").classList.remove("open");

  if (link.dataset.action === "dashboard") {
    event.preventDefault();
    return;
  }

  const url = new URL(link.href, window.location.href);
  const sectionId = publicPageSections[url.pathname.replace(/\/+$/, "")];
  if (url.origin !== window.location.origin || !sectionId) return;

  event.preventDefault();
  if (url.pathname !== window.location.pathname) {
    window.history.pushState({ path: url.pathname }, "", url.pathname);
  }
  showPublicPage(sectionId);
});
applyRouteFromUrl().catch((error) => {
  console.error("Portal PMB gagal memuat halaman.", error);
  toast("Halaman gagal dimuat. Coba muat ulang.");
});