function scrollToPreview() {
  const preview = document.getElementById("preview");

  if (preview) {
    preview.scrollIntoView({
      behavior: "smooth"
    });
  }
}

const API_BASE_URL = "http://127.0.0.1:5000/api";

async function loginUser(event) {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!email || !password) {
    alert("Please enter email and password.");
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: email,
        password: password
      })
    });

    const result = await response.json();

 if (!response.ok || !result.success) {
  const message = result.message || "Login failed.";

  alert(message);

  if (
    message.toLowerCase().includes("trial has expired") ||
    message.toLowerCase().includes("choose a subscription plan")
  ) {
    window.location.href = "plans.html";
  }

  return;
}

    localStorage.setItem("db_logged_in", "true");
    localStorage.setItem("db_token", result.token);
    localStorage.setItem("db_user", JSON.stringify(result.data));
console.log("Logged in user:", result.data);
    window.location.href = "dashboard.html";
  } catch (error) {
    console.error("Login error:", error);
    alert("Backend connection failed. Make sure backend server is running.");
  }
}
/* Patients */

function getAuthToken() {
  return localStorage.getItem("db_token");
}

async function addPatient(event) {
  event.preventDefault();

  const token = getAuthToken();

  if (!token) {
    alert("Please login first.");
    window.location.href = "login.html";
    return;
  }

  const patientData = {
    name: document.getElementById("patientName").value.trim(),
    mrn: document.getElementById("patientMrn").value.trim(),
    dobOrAge: document.getElementById("patientDob").value.trim(),
    facility: document.getElementById("patientFacility").value.trim(),
    primaryDiagnosis: document.getElementById("patientDiagnosis").value.trim(),
    dialysisAccessType: document.getElementById("patientAccess").value.trim(),
    currentMedications: document.getElementById("patientMedication").value.trim()
  };

  if (!patientData.name || !patientData.mrn || !patientData.facility) {
    alert("Patient name, MRN, and facility are required.");
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/patients`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(patientData)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to add patient.");
      return;
    }

    document.getElementById("patientName").value = "";
    document.getElementById("patientMrn").value = "";
    document.getElementById("patientDob").value = "";
    document.getElementById("patientFacility").value = "";
    document.getElementById("patientDiagnosis").value = "";
    document.getElementById("patientAccess").value = "";
    document.getElementById("patientMedication").value = "";

    alert("Patient saved successfully.");
    renderPatients();
  } catch (error) {
    console.error("Add patient error:", error);
    alert("Backend connection failed. Make sure backend server is running.");
  }
}

async function renderPatients() {
  const patientList = document.getElementById("patientList");

  if (!patientList) {
    return;
  }

  const token = getAuthToken();

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const searchValue = document.getElementById("patientSearch")?.value.trim() || "";

  try {
    const response = await fetch(
      `${API_BASE_URL}/patients?search=${encodeURIComponent(searchValue)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      patientList.innerHTML = `
        <div class="patient-card">
          <h3>Unable to load patients</h3>
          <p>${result.message || "Please try again."}</p>
        </div>
      `;
      return;
    }

    const patients = result.data || [];

    patientList.innerHTML = "";

    if (patients.length === 0) {
      patientList.innerHTML = `
        <div class="patient-card">
          <h3>No patients found</h3>
          <p>Add a patient record to begin treatment documentation.</p>
        </div>
      `;
      return;
    }

    patients.forEach(function (patient) {
      const patientName = patient.name || "Unnamed Patient";
      const patientMrn = patient.mrn || "Not added";

      const patientFacility =
        patient.facilityName ||
        patient.facility?.name ||
        "Not added";

      const safeName = String(patientName).replace(/'/g, "\\'");
      const safeMrn = String(patientMrn).replace(/'/g, "\\'");
      const safeFacility = String(patientFacility).replace(/'/g, "\\'");

      const initials = patientName
        .split(" ")
        .map(function (word) {
          return word[0];
        })
        .join("")
        .slice(0, 2)
        .toUpperCase();

      const card = document.createElement("div");
      card.className = "patient-card";

      card.innerHTML = `
        <div class="patient-card-head">
          <div>
            <h3>${patientName}</h3>
            <p>MRN: ${patientMrn} • ${patientFacility}</p>
          </div>
          <div class="record-avatar">${initials}</div>
        </div>

        <div class="patient-meta">
          <span>Diagnosis: ${patient.primaryDiagnosis || "Not added"}</span>
          <span>Access: ${patient.dialysisAccessType || "Not added"}</span>
          <span>Medication: ${patient.currentMedications || "Not added"}</span>
          <span>DOB / Age: ${patient.dobOrAge || "Not added"}</span>
        </div>

        <div class="action-row">
          <button class="secondary-btn" onclick="openPatientDetail('${patient._id}')">
            View Profile
          </button>

          <button class="primary-btn" onclick="startTreatmentForPatient('${patient._id}', '${safeName}', '${safeMrn}', '${safeFacility}')">
            Start Treatment
          </button>
        </div>
      `;

      patientList.appendChild(card);
    });
  } catch (error) {
    console.error("Load patients error:", error);

    patientList.innerHTML = `
      <div class="patient-card">
        <h3>Frontend patient rendering failed</h3>
        <p>${error.message}</p>
      </div>
    `;
  }
}

function startTreatmentForPatient(patientId, name, mrn, facility) {
  localStorage.setItem(
    "selected_patient",
    JSON.stringify({
      patientId,
      name,
      mrn,
      facility
    })
  );

  window.location.href = "treatment.html";
}
/* Facilities */

function getFacilities() {
  const savedFacilities = localStorage.getItem("db_facilities");

  if (savedFacilities) {
    return JSON.parse(savedFacilities);
  }

  const demoFacilities = [
    {
      name: "Central Dialysis Facility",
      ip: "192.168.10.25",
      level: "Full Treatment Review",
      status: "Active"
    },
    {
      name: "North Care Dialysis Center",
      ip: "172.16.24.11",
      level: "Read-only Treatment Records",
      status: "Read Only"
    },
    {
      name: "Liberty Renal Clinic",
      ip: "Pending",
      level: "Awaiting approval",
      status: "Pending"
    }
  ];

  localStorage.setItem("db_facilities", JSON.stringify(demoFacilities));
  return demoFacilities;
}

function saveFacilities(facilities) {
  localStorage.setItem("db_facilities", JSON.stringify(facilities));
}

function addFacility(event) {
  event.preventDefault();

  const facility = {
    name: getInputValue("facilityName"),
    ip: getInputValue("facilityIp"),
    level: getInputValue("facilityLevel"),
    status: "Active"
  };

  const facilities = getFacilities();
  facilities.unshift(facility);
  saveFacilities(facilities);

  document.getElementById("facilityName").value = "";
  document.getElementById("facilityIp").value = "";
  document.getElementById("facilityLevel").value = "";

  renderFacilities();
}

function renderFacilities() {
  const facilityList = document.getElementById("facilityList");

  if (!facilityList) {
    return;
  }

  const facilities = getFacilities();

  facilityList.innerHTML = "";

  facilities.forEach(function (facility) {
    const initials = facility.name
      .split(" ")
      .map(function (word) {
        return word[0];
      })
      .join("")
      .slice(0, 2)
      .toUpperCase();

    let tagClass = "blue";

    if (facility.status.toLowerCase().includes("active")) {
      tagClass = "green";
    }

    if (facility.status.toLowerCase().includes("pending")) {
      tagClass = "yellow";
    }

    const item = document.createElement("div");
    item.className = "record-item";

    item.innerHTML = `
      <div class="record-avatar">${initials}</div>
      <div>
        <strong>${facility.name}</strong>
        <p>Allowed IP: ${facility.ip} • Access: ${facility.level}</p>
        <small>Every access will be tracked in audit logs in the real backend.</small>
      </div>
      <span class="tag ${tagClass}">${facility.status}</span>
    `;

    facilityList.appendChild(item);
  });
}

/* Treatment Draft */

function getInputValue(id) {
  const input = document.getElementById(id);
  return input ? input.value.trim() : "";
}

function setInputValue(id, value) {
  const input = document.getElementById(id);

  if (input) {
    input.value = value || "";
  }
}

function autoSaveTreatment() {
  const treatmentData = {
    tPatientName: getInputValue("tPatientName"),
    tMrn: getInputValue("tMrn"),
    tFacility: getInputValue("tFacility"),
    tStaff: getInputValue("tStaff"),
    tDate: getInputValue("tDate"),

    duration: getInputValue("duration"),
    dialyzer: getInputValue("dialyzer"),
    bfrOrder: getInputValue("bfrOrder"),
    dfrOrder: getInputValue("dfrOrder"),
    ufGoal: getInputValue("ufGoal"),
    heparin: getInputValue("heparin"),
    doctorInstructions: getInputValue("doctorInstructions"),

    preWeight: getInputValue("preWeight"),
    preBP: getInputValue("preBP"),
    prePulse: getInputValue("prePulse"),
    accessCondition: getInputValue("accessCondition"),
    chiefComplaint: getInputValue("chiefComplaint"),
    breathSounds: getInputValue("breathSounds"),
    cardiacRhythm: getInputValue("cardiacRhythm"),

    chlorine: getInputValue("chlorine"),
    machineTemp: getInputValue("machineTemp"),
    conductivity: getInputValue("conductivity"),
    ph: getInputValue("ph"),

    postWeight: getInputValue("postWeight"),
    postBP: getInputValue("postBP"),
    treatmentOutcome: getInputValue("treatmentOutcome"),
    doctorReview: getInputValue("doctorReview"),
    patientResponse: getInputValue("patientResponse"),
    complications: getInputValue("complications"),
    recommendations: getInputValue("recommendations"),

    initials: getInputValue("initials"),
    signatureName: getInputValue("signatureName"),
    finalNotes: getInputValue("finalNotes")
  };

  localStorage.setItem("db_treatment_draft", JSON.stringify(treatmentData));

  const now = new Date().toLocaleTimeString();

  const saveStatus = document.getElementById("saveStatus");
  const sidebarSave = document.getElementById("sidebarSave");

  if (saveStatus) {
    saveStatus.textContent = "Saved " + now;
  }

  if (sidebarSave) {
    sidebarSave.textContent = "Saved";
  }
  scheduleBackendAutosave();
}

function loadTreatmentDraft() {
  const savedDraft = localStorage.getItem("db_treatment_draft");

  if (!savedDraft) {
    const dateInput = document.getElementById("tDate");

    if (dateInput) {
      dateInput.valueAsDate = new Date();
    }

    return;
  }

  const data = JSON.parse(savedDraft);

  Object.keys(data).forEach(function (key) {
    setInputValue(key, data[key]);
  });
}

function clearTreatmentDraft() {
  const confirmClear = confirm("Clear current treatment draft?");

  if (!confirmClear) {
    return;
  }

  localStorage.removeItem("db_treatment_draft");
  location.reload();
}

function addFlowRow() {
  const flowRows = document.getElementById("flowRows");

  if (!flowRows) {
    return;
  }

  const row = document.createElement("tr");

  row.innerHTML = `
    <td><input type="time" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="BP" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="Pulse" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="AP" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="VP" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="TMP" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="BFR" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="DFR" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="UF Rate" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="UF Removed" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="Symptoms" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="Intervention" onchange="autoSaveTreatment()" /></td>
    <td><input placeholder="Notes" onchange="autoSaveTreatment()" /></td>
  `;

  flowRows.appendChild(row);
}

function startDictation(fieldId) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Voice dictation is not supported in this browser. Please use Chrome.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.start();

  recognition.onresult = function (event) {
    const transcript = event.results[0][0].transcript;
    const field = document.getElementById(fieldId);

    if (field) {
      field.value = transcript;
      autoSaveTreatment();
    }
  };

  recognition.onerror = function () {
    alert("Voice dictation failed. Please try again.");
  };
}

function fileSelected() {
  const fileInput = document.getElementById("flowsheetFile");
  const fileStatus = document.getElementById("fileStatus");

  if (!fileInput || !fileStatus) {
    return;
  }

  if (fileInput.files.length > 0) {
    fileStatus.textContent = "Selected file: " + fileInput.files[0].name;
  } else {
    fileStatus.textContent = "No file selected yet.";
  }
}

function extractDemo() {
  alert("OCR extraction will be connected later using AWS Textract or Google Document AI.");
}

function signAndLock() {
  const initials = getInputValue("initials");
  const signatureName = getInputValue("signatureName");

  if (!initials || !signatureName) {
    alert("Please enter initials and signature name before signing.");
    return;
  }

  alert("Treatment record signed and locked. In the real backend, this will save the final record securely and prevent normal edits.");
}

function exportDemo() {
  alert("PDF export will be connected in the backend phase. Prototype export button is ready.");
}

/* Records Search */

function filterRecords() {
  const searchInput = document.getElementById("recordSearch");

  if (!searchInput) {
    return;
  }

  const searchValue = searchInput.value.toLowerCase();
  const items = document.querySelectorAll(".record-search-item");

  items.forEach(function (item) {
    const data = item.getAttribute("data-search").toLowerCase();

    if (data.includes(searchValue)) {
      item.style.display = "grid";
    } else {
      item.style.display = "none";
    }
  });
}
function openMobileMenu() {
  const sidebar = document.querySelector(".sidebar");
  const backdrop = document.getElementById("drawerBackdrop");

  if (sidebar) {
    sidebar.classList.add("open");
  }

  if (backdrop) {
    backdrop.classList.add("show");
  }

  document.body.style.overflow = "hidden";
}

function closeMobileMenu() {
  const sidebar = document.querySelector(".sidebar");
  const backdrop = document.getElementById("drawerBackdrop");

  if (sidebar) {
    sidebar.classList.remove("open");
  }

  if (backdrop) {
    backdrop.classList.remove("show");
  }

  document.body.style.overflow = "";
}
function openMobileMenu() {
  document.querySelector(".sidebar")?.classList.add("mobile-open");
  document.getElementById("mobileOverlay")?.classList.add("show");
}

function closeMobileMenu() {
  document.querySelector(".sidebar")?.classList.remove("mobile-open");
  document.getElementById("mobileOverlay")?.classList.remove("show");
}
function goBack() {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    window.location.href = "dashboard.html";
  }
}
function protectFrontendPage() {
const publicPages = [
  "index.html",
  "login.html",
  "signup.html",
  "plans.html",
  "hipaa-guidelines.html",
  ""
];

  const currentPage = window.location.pathname.split("/").pop();

  if (!publicPages.includes(currentPage)) {
    const token = localStorage.getItem("db_token");

    if (!token) {
      window.location.href = "login.html";
    }
  }
}

protectFrontendPage();
function logoutUser() {
  localStorage.removeItem("db_logged_in");
  localStorage.removeItem("db_token");
  localStorage.removeItem("db_user");

  window.location.href = "login.html";
}
function loadTreatmentDraft() {
  const selectedPatient = localStorage.getItem("selected_patient");

  if (selectedPatient) {
    const patient = JSON.parse(selectedPatient);

    const patientNameInput = document.getElementById("tPatientName");
    const mrnInput = document.getElementById("tMrn");
    const facilityInput = document.getElementById("tFacility");

    if (patientNameInput) patientNameInput.value = patient.name || "";
    if (mrnInput) mrnInput.value = patient.mrn || "";
    if (facilityInput) facilityInput.value = patient.facility || "";
  }

  const savedDraft = localStorage.getItem("db_treatment_draft");

  if (savedDraft) {
    const data = JSON.parse(savedDraft);

    Object.keys(data).forEach(function (key) {
      const input = document.getElementById(key);

      if (input) {
        input.value = data[key] || "";
      }
    });
  }

  const dateInput = document.getElementById("tDate");

  if (dateInput && !dateInput.value) {
    dateInput.valueAsDate = new Date();
  }
}

function collectMonitoringRows() {
  const rows = document.querySelectorAll("#flowRows tr");
  const monitoringRows = [];

  rows.forEach(function (row) {
    const inputs = row.querySelectorAll("input");

    if (inputs.length >= 13) {
      const rowData = {
        time: inputs[0].value,
        bp: inputs[1].value,
        pulse: inputs[2].value,
        ap: inputs[3].value,
        vp: inputs[4].value,
        tmp: inputs[5].value,
        bfr: inputs[6].value,
        dfr: inputs[7].value,
        ufRate: inputs[8].value,
        ufRemoved: inputs[9].value,
        symptoms: inputs[10].value,
        intervention: inputs[11].value,
        notes: inputs[12].value
      };

      const hasAnyValue = Object.values(rowData).some(function (value) {
        return value && value.trim() !== "";
      });

      if (hasAnyValue) {
        monitoringRows.push(rowData);
      }
    }
  });

  return monitoringRows;
}

function getCheckboxValue(index) {
  const checkboxes = document.querySelectorAll(".check-grid input[type='checkbox']");
  return checkboxes[index] ? checkboxes[index].checked : false;
}

async function signAndLock() {
  const token = localStorage.getItem("db_token");

  if (!token) {
    alert("Please login first.");
    window.location.href = "login.html";
    return;
  }

  const patientName = document.getElementById("tPatientName")?.value.trim();
  const mrn = document.getElementById("tMrn")?.value.trim();
  const facility = document.getElementById("tFacility")?.value.trim();
  const initials = document.getElementById("initials")?.value.trim();
  const signatureName = document.getElementById("signatureName")?.value.trim();
  const finalNotes = document.getElementById("finalNotes")?.value.trim();

  if (!patientName || !mrn || !facility) {
    alert("Patient name, MRN, and facility are required.");
    return;
  }

  if (!initials || !signatureName) {
    alert("Please enter staff initials and signature name before signing.");
    return;
  }

  const payload = getCurrentTreatmentPayload("Pending Review");
  let treatmentId = getTreatmentDraftId();

  try {
    if (treatmentId) {
      const updateResponse = await fetch(`${API_BASE_URL}/treatments/${treatmentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const updateResult = await updateResponse.json();

      if (!updateResponse.ok || !updateResult.success) {
        console.warn("Old draft update failed. Creating new treatment record instead.");

        clearTreatmentDraftId();
        treatmentId = "";
      }
    }

    if (!treatmentId) {
      const createResponse = await fetch(`${API_BASE_URL}/treatments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const createResult = await createResponse.json();

      if (!createResponse.ok || !createResult.success) {
        alert(createResult.message || "Failed to create treatment record.");
        return;
      }

      treatmentId = createResult.data._id;

      if (typeof setTreatmentDraftId === "function") {
        setTreatmentDraftId(treatmentId);
      } else {
        localStorage.setItem("db_treatment_draft_id", treatmentId);
      }
    }

    const signResponse = await fetch(`${API_BASE_URL}/treatments/${treatmentId}/sign`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        initials,
        signatureName,
        finalNotes
      })
    });

    const signResult = await signResponse.json();

    if (!signResponse.ok || !signResult.success) {
      alert(signResult.message || "Failed to sign treatment record.");
      return;
    }

    localStorage.removeItem("db_treatment_draft");
    localStorage.removeItem("selected_patient");
    localStorage.removeItem("uploaded_treatment_files");
    clearTreatmentDraftId();

    alert("Treatment record signed and locked successfully.");
    window.location.href = "records.html";
  } catch (error) {
    console.error("Treatment sign error:", error);
    alert("Backend connection failed while signing treatment.");
  }
}




async function loadTreatmentRecords() {
  const recordsList = document.getElementById("recordsList");

  if (!recordsList) {
    return;
  }

  const token = getAuthToken();

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const searchValue = document.getElementById("recordSearch")?.value.trim() || "";

  recordsList.innerHTML = `
    <div class="patient-card">
      <h3>Loading treatment records...</h3>
      <p>Please wait while records load.</p>
    </div>
  `;

  try {
    const response = await fetch(
      `${API_BASE_URL}/treatments?search=${encodeURIComponent(searchValue)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      recordsList.innerHTML = `
        <div class="patient-card">
          <h3>Unable to load treatment records</h3>
          <p>${result.message || "Please try again."}</p>
        </div>
      `;
      return;
    }

    const records = result.data || [];

    recordsList.innerHTML = "";

    if (records.length === 0) {
      recordsList.innerHTML = `
        <div class="patient-card">
          <h3>No treatment records found</h3>
          <p>Create a new treatment record to begin clinical documentation.</p>
        </div>
      `;
      return;
    }

    records.forEach(function (record) {
      const isLocked =
        record.isLocked === true ||
        record.status === "Locked" ||
        record.status === "Signed";

      const patientName = record.patientName || "Unnamed Patient";
      const mrn = record.mrn || "Not added";
      const facility =
        record.facilityName ||
        record.facility?.name ||
        "Not added";

      const status = isLocked ? "Locked" : record.status || "Draft";
      const statusClass = isLocked ? "green" : "blue";

      const treatmentDate = record.treatmentDate
        ? new Date(record.treatmentDate).toLocaleDateString()
        : "No date";

      const outcome =
        record.postTreatmentResult?.treatmentOutcome ||
        "Outcome not added";

      const card = document.createElement("div");
      card.className = "record-item";

      card.innerHTML = `
        <div class="record-avatar">${getInitials(patientName)}</div>

        <div>
          <h3>${patientName}</h3>
          <p>MRN: ${mrn} • ${facility}</p>

          <div class="patient-meta">
            <span>Date: ${treatmentDate}</span>
            <span>Status: ${status}</span>
            <span>Outcome: ${outcome}</span>
            <span>Files: ${record.uploadedFiles?.length || 0}</span>
          </div>
        </div>

        <div class="record-actions">
          <span class="tag ${statusClass}">
            ${isLocked ? "Signed & Locked" : status}
          </span>

          <button class="secondary-btn small-btn" onclick="openTreatmentDetail('${record._id}')">
            View
          </button>

          ${
            !isLocked
              ? `
                <button class="primary-btn small-btn" onclick="resumeTreatmentDraft('${record._id}')">
                  Resume Draft
                </button>
              `
              : `
                <button class="dark-btn small-btn" disabled title="Locked records cannot be edited">
                  Locked
                </button>
              `
          }
        </div>
      `;

      recordsList.appendChild(card);
    });

    setTimeout(function () {
      applyActionPermissions();
    }, 200);
  } catch (error) {
    console.error("Load treatment records error:", error);

    recordsList.innerHTML = `
      <div class="patient-card">
        <h3>Frontend treatment rendering failed</h3>
        <p>${error.message}</p>
      </div>
    `;
  }
}

async function addFacility(event) {
  event.preventDefault();

  const token = localStorage.getItem("db_token");

  if (!token) {
    alert("Please login first.");
    window.location.href = "login.html";
    return;
  }

  const facilityData = {
    name: document.getElementById("facilityName").value.trim(),
    authorizedIp: document.getElementById("facilityIp").value.trim(),
    accessLevel: document.getElementById("facilityLevel").value.trim(),
    status: "Active"
  };

  if (!facilityData.name || !facilityData.authorizedIp || !facilityData.accessLevel) {
    alert("Facility name, IP address, and access level are required.");
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/facilities`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(facilityData)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to add facility.");
      return;
    }

    document.getElementById("facilityName").value = "";
    document.getElementById("facilityIp").value = "";
    document.getElementById("facilityLevel").value = "";

    alert("Facility access saved successfully.");
    loadFacilities();
  } catch (error) {
    console.error("Add facility error:", error);
    alert("Backend connection failed. Make sure backend server is running.");
  }
}

async function loadFacilities() {
  const facilityList = document.getElementById("facilityList");

  if (!facilityList) {
    return;
  }

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  facilityList.innerHTML = `
    <div class="patient-card">
      <h3>Loading connected facilities...</h3>
      <p>Please wait while secure exchange records load.</p>
    </div>
  `;

  try {
    const response = await fetch(`${API_BASE_URL}/facilities`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      facilityList.innerHTML = `
        <div class="patient-card">
          <h3>Unable to load facilities</h3>
          <p>${result.message || "Please try again."}</p>
        </div>
      `;
      return;
    }

    const facilities = result.data;

    facilityList.innerHTML = "";

    if (facilities.length === 0) {
      facilityList.innerHTML = `
        <div class="patient-card">
          <h3>No facilities connected</h3>
          <p>Add a facility access record to begin secure exchange setup.</p>
        </div>
      `;
      return;
    }

    facilities.forEach(function (facility) {
      const initials = facility.name
        .split(" ")
        .map(function (word) {
          return word[0];
        })
        .join("")
        .slice(0, 2)
        .toUpperCase();

      let tagClass = "blue";

      if ((facility.status || "").toLowerCase().includes("active")) {
        tagClass = "green";
      }

      if ((facility.status || "").toLowerCase().includes("pending")) {
        tagClass = "yellow";
      }

      const item = document.createElement("div");
      item.className = "record-item";

      item.innerHTML = `
        <div class="record-avatar">${initials}</div>

        <div>
          <strong>${facility.name}</strong>
          <p>Allowed IP: ${facility.authorizedIp || "Not added"} • Access: ${facility.accessLevel || "Not added"}</p>
          <small>Status: ${facility.status || "Pending"} • Every access will be tracked in audit logs.</small>
        </div>

        <span class="tag ${tagClass}">${facility.status || "Pending"}</span>
      `;

      facilityList.appendChild(item);
    });
  } catch (error) {
    console.error("Load facilities error:", error);

    facilityList.innerHTML = `
      <div class="patient-card">
        <h3>Backend connection failed</h3>
        <p>Make sure backend server is running on port 5000.</p>
      </div>
    `;
  }
}
async function loadDashboardData() {
  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const headers = {
      Authorization: `Bearer ${token}`
    };

    const [patientsRes, treatmentsRes, facilitiesRes] = await Promise.all([
      fetch(`${API_BASE_URL}/patients`, { headers }),
      fetch(`${API_BASE_URL}/treatments`, { headers }),
      fetch(`${API_BASE_URL}/facilities`, { headers })
    ]);

    const patientsResult = await patientsRes.json();
    const treatmentsResult = await treatmentsRes.json();
    const facilitiesResult = await facilitiesRes.json();

    const patients = patientsResult.success ? patientsResult.data : [];
    const treatments = treatmentsResult.success ? treatmentsResult.data : [];
    const facilities = facilitiesResult.success ? facilitiesResult.data : [];

    const lockedTreatments = treatments.filter(function (treatment) {
      return (
        treatment.isLocked === true ||
        treatment.status === "Locked" ||
        treatment.status === "Signed"
      );
    });

    setDashboardNumber("totalPatients", patients.length);
    setDashboardNumber("totalTreatments", treatments.length);
    setDashboardNumber("lockedTreatments", lockedTreatments.length);
    setDashboardNumber("totalFacilities", facilities.length);

    renderDashboardRecentRecords(treatments.slice(0, 5));
  } catch (error) {
    console.error("Dashboard load error:", error);

    const recentBox = document.getElementById("dashboardRecentRecords");

    if (recentBox) {
      recentBox.innerHTML = `
        <div class="patient-card">
          <h3>Dashboard data failed to load</h3>
          <p>Make sure backend server is running on port 5000.</p>
        </div>
      `;
    }
  }
}

function setDashboardNumber(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value;
  }
}

function renderDashboardRecentRecords(records) {
  const recentBox = document.getElementById("dashboardRecentRecords");

  if (!recentBox) {
    return;
  }

  recentBox.innerHTML = "";

  if (!records || records.length === 0) {
    recentBox.innerHTML = `
      <div class="patient-card">
        <h3>No recent treatment records</h3>
        <p>New treatment documentation will appear here after records are created.</p>
      </div>
    `;
    return;
  }

  records.forEach(function (record) {
    const patientName = record.patientName || "Unnamed Patient";
    const mrn = record.mrn || "N/A";

    const facilityName =
      record.facilityName ||
      record.facility?.name ||
      "Not added";

    const isLocked =
      record.isLocked === true ||
      record.status === "Locked" ||
      record.status === "Signed";

    const status = isLocked ? "Locked" : record.status || "Draft";
    const statusClass = isLocked ? "green" : "blue";

    const duration =
      record.doctorOrders?.duration ||
      "Duration not added";

    const ufGoal =
      record.doctorOrders?.ufGoal ||
      "UF goal not added";

    const initials = typeof getInitials === "function"
      ? getInitials(patientName)
      : patientName.slice(0, 2).toUpperCase();

    const card = document.createElement("div");
    card.className = "record-item";

    card.innerHTML = `
      <div class="record-avatar">${initials}</div>

      <div>
        <h3>${patientName}</h3>
        <p>MRN: ${mrn} • ${facilityName}</p>
        <small>${duration} • ${ufGoal} • ${status}</small>
      </div>

      <div class="record-actions">
        <span class="tag ${statusClass}">
          ${isLocked ? "Signed & Locked" : status}
        </span>

        <button class="secondary-btn small-btn" onclick="openTreatmentDetail('${record._id}')">
          View
        </button>
      </div>
    `;

    recentBox.appendChild(card);
  });
}
function openTreatmentDetail(treatmentId) {
  localStorage.setItem("selected_treatment_id", treatmentId);
  window.location.href = "record-detail.html";
}

async function loadTreatmentDetail() {
  const detailBox = document.getElementById("recordDetailBox");

  if (!detailBox) return;

  const token = localStorage.getItem("db_token");
  const treatmentId = localStorage.getItem("selected_treatment_id");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  if (!treatmentId) {
    detailBox.innerHTML = `
      <div class="panel">
        <h2>No record selected</h2>
        <p>Please go back to Treatment Records and select a record.</p>
      </div>
    `;
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/treatments/${treatmentId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      detailBox.innerHTML = `
        <div class="panel">
          <h2>Unable to load record</h2>
          <p>${result.message || "Please try again."}</p>
        </div>
      `;
      return;
    }

    renderTreatmentDetail(result.data);
  } catch (error) {
    console.error("Treatment detail error:", error);

    detailBox.innerHTML = `
      <div class="panel">
        <h2>Backend connection failed</h2>
        <p>Make sure backend is running on port 5000.</p>
      </div>
    `;
  }
}

function safeValue(value) {
  return value && value !== "" ? value : "Not added";
}

function detailItem(label, value) {
  return `
    <div class="detail-item">
      <span>${label}</span>
      <strong>${safeValue(value)}</strong>
    </div>
  `;
}

function renderTreatmentDetail(treatment) {
  const detailBox = document.getElementById("recordDetailBox");

  const title = document.getElementById("detailTitle");
  const subtitle = document.getElementById("detailSubtitle");

  if (!detailBox) return;

  const facilityName =
    treatment.facilityName ||
    treatment.facility?.name ||
    "No facility";

  const status = treatment.isLocked ? "Locked" : treatment.status || "Draft";
  const isLocked =
    treatment.isLocked === true ||
    treatment.status === "Locked" ||
    treatment.status === "Signed";

  const lockedText = isLocked ? "Signed & Locked" : status;
  const lockedClass = isLocked ? "green" : "blue";

  if (title) {
    title.textContent = treatment.patientName || "Treatment Record";
  }

  if (subtitle) {
    subtitle.textContent = `MRN: ${treatment.mrn || "N/A"} • ${facilityName} • Status: ${lockedText}`;
  }

  const orders = treatment.doctorOrders || {};
  const pre = treatment.preTreatmentAssessment || {};
  const safety = treatment.safetyChecks || {};
  const post = treatment.postTreatmentResult || {};
  const sign = treatment.signOff || {};

  const uploadedFiles = treatment.uploadedFiles || [];
  const monitoringRows = treatment.monitoringRows || [];

  const signedBy =
    sign.signedBy?.fullName ||
    sign.signedBy?.email ||
    treatment.signOff?.signedBy?.fullName ||
    "Not available";

  const createdBy =
    treatment.createdBy?.fullName ||
    treatment.createdBy?.email ||
    "Not available";

  const treatmentDate = treatment.treatmentDate
    ? new Date(treatment.treatmentDate).toLocaleString()
    : "Not added";

  const signedAt = sign.signedAt
    ? new Date(sign.signedAt).toLocaleString()
    : "Not signed";

  const monitoringTable = monitoringRows.length
    ? `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>BP</th>
              <th>Pulse</th>
              <th>AP</th>
              <th>VP</th>
              <th>TMP</th>
              <th>BFR</th>
              <th>DFR</th>
              <th>UF Rate</th>
              <th>UF Removed</th>
              <th>Symptoms</th>
              <th>Intervention</th>
              <th>Notes</th>
            </tr>
          </thead>

          <tbody>
            ${monitoringRows.map(function (row) {
              return `
                <tr>
                  <td>${safeValue(row.time)}</td>
                  <td>${safeValue(row.bp)}</td>
                  <td>${safeValue(row.pulse)}</td>
                  <td>${safeValue(row.ap)}</td>
                  <td>${safeValue(row.vp)}</td>
                  <td>${safeValue(row.tmp)}</td>
                  <td>${safeValue(row.bfr)}</td>
                  <td>${safeValue(row.dfr)}</td>
                  <td>${safeValue(row.ufRate)}</td>
                  <td>${safeValue(row.ufRemoved)}</td>
                  <td>${safeValue(row.symptoms)}</td>
                  <td>${safeValue(row.intervention)}</td>
                  <td>${safeValue(row.notes)}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `
    : `
      <div class="patient-card">
        <h3>No monitoring rows added</h3>
        <p>No intra-treatment readings were documented for this record.</p>
      </div>
    `;

  const filesHtml = uploadedFiles.length > 0
    ? uploadedFiles.map(function (file) {
        const fileLink = file.fileUrl && file.fileUrl.startsWith("http")
          ? file.fileUrl
          : `${API_BASE_URL.replace("/api", "")}${file.fileUrl || ""}`;

        return `
          <div class="detail-item">
            <span>${file.fileType || "Uploaded File"}</span>
            <strong>
              <a href="${fileLink}" target="_blank">
                ${file.fileName || "View uploaded file"}
              </a>
            </strong>
          </div>
        `;
      }).join("")
    : `
      <div class="patient-card">
        <h3>No files uploaded</h3>
        <p>No flowsheets or supporting files are attached to this treatment record.</p>
      </div>
    `;

  detailBox.innerHTML = `
    <section class="panel profile-header-card">
      <div class="panel-head">
        <div>
          <span class="page-kicker">Clinical Treatment Summary</span>
          <h2>${treatment.patientName || "Treatment Record"}</h2>
          <p>MRN: ${treatment.mrn || "N/A"} • ${facilityName}</p>
        </div>

        <span class="status-pill ${lockedClass}">
          ${lockedText}
        </span>
      </div>

      <div class="detail-grid">
        ${detailItem("Patient Name", treatment.patientName)}
        ${detailItem("MRN / Patient ID", treatment.mrn)}
        ${detailItem("Facility", facilityName)}
        ${detailItem("Treating Staff", treatment.treatingStaff)}
        ${detailItem("Treatment Date", treatmentDate)}
        ${detailItem("Created By", createdBy)}
        ${detailItem("Record Status", lockedText)}
        ${detailItem("Locked", isLocked ? "Yes" : "No")}
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Doctor Prescription / Orders</h2>
          <p>Clinical treatment orders and dialysis prescription details.</p>
        </div>

        <span class="status-pill blue">Orders</span>
      </div>

      <div class="detail-grid">
        ${detailItem("Duration", orders.duration)}
        ${detailItem("Dialyzer", orders.dialyzer)}
        ${detailItem("BFR Order", orders.bfrOrder)}
        ${detailItem("DFR Order", orders.dfrOrder)}
        ${detailItem("UF Goal", orders.ufGoal)}
        ${detailItem("Heparin", orders.heparin)}
      </div>

      ${detailItem("Doctor Instructions", orders.doctorInstructions)}
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Pre-Treatment Assessment</h2>
          <p>Patient condition before dialysis treatment started.</p>
        </div>

        <span class="status-pill blue">Assessment</span>
      </div>

      <div class="detail-grid">
        ${detailItem("Pre Weight", pre.preWeight)}
        ${detailItem("Pre BP", pre.preBP)}
        ${detailItem("Pulse", pre.prePulse)}
        ${detailItem("Access Condition", pre.accessCondition)}
        ${detailItem("Chief Complaint", pre.chiefComplaint)}
        ${detailItem("Breath Sounds", pre.breathSounds)}
        ${detailItem("Cardiac Rhythm", pre.cardiacRhythm)}
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Safety Checks</h2>
          <p>Machine, patient identity, access, and emergency readiness verification.</p>
        </div>

        <span class="status-pill blue">Safety</span>
      </div>

      <div class="detail-grid">
        ${detailItem("Chlorine", safety.chlorine)}
        ${detailItem("Machine Temp", safety.machineTemp)}
        ${detailItem("Conductivity", safety.conductivity)}
        ${detailItem("pH", safety.ph)}
        ${detailItem("Machine Checked", safety.machineChecked ? "Yes" : "No")}
        ${detailItem("Access Verified", safety.accessVerified ? "Yes" : "No")}
        ${detailItem("Emergency Equipment Ready", safety.emergencyEquipmentReady ? "Yes" : "No")}
        ${detailItem("Patient Identity Confirmed", safety.patientIdentityConfirmed ? "Yes" : "No")}
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Intra-Treatment Monitoring</h2>
          <p>Vitals, machine readings, symptoms, interventions, and treatment notes.</p>
        </div>

        <span class="status-pill blue">${monitoringRows.length} Rows</span>
      </div>

      ${monitoringTable}
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Post-Treatment Result / After Effect</h2>
          <p>Outcome, patient response, complications, and recommendations.</p>
        </div>

        <span class="status-pill blue">Outcome</span>
      </div>

      <div class="detail-grid">
        ${detailItem("Post Weight", post.postWeight)}
        ${detailItem("Post BP", post.postBP)}
        ${detailItem("Treatment Outcome", post.treatmentOutcome)}
        ${detailItem("Doctor Review", post.doctorReview)}
      </div>

      ${detailItem("Patient Response", post.patientResponse)}
      ${detailItem("Complications / Symptoms", post.complications)}
      ${detailItem("Recommendations", post.recommendations)}
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Uploaded Flowsheet / Supporting Files</h2>
          <p>Attached PDFs, images, or treatment files linked with this record.</p>
        </div>

        <span class="status-pill blue">${uploadedFiles.length} Files</span>
      </div>

      <div class="detail-grid">
        ${filesHtml}
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Final Sign-off</h2>
          <p>Clinical sign-off details for the final record.</p>
        </div>

        <span class="status-pill ${isLocked ? "green" : "yellow"}">
          ${isLocked ? "Signed" : "Not Finalized"}
        </span>
      </div>

      <div class="detail-grid">
        ${detailItem("Initials", sign.initials)}
        ${detailItem("Signature Name", sign.signatureName)}
        ${detailItem("Signed By", signedBy)}
        ${detailItem("Signed At", signedAt)}
      </div>

      ${detailItem("Final Notes", sign.finalNotes)}
    </section>
  `;
}
let allAuditLogs = [];

async function loadAuditLogs() {
  const auditList = document.getElementById("auditList");

  if (!auditList) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  auditList.innerHTML = `
    <div class="patient-card">
      <h3>Loading audit logs...</h3>
      <p>Please wait while security logs are fetched.</p>
    </div>
  `;

  try {
    const response = await fetch(`${API_BASE_URL}/audits`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      auditList.innerHTML = `
        <div class="patient-card">
          <h3>Unable to load audit logs</h3>
          <p>${result.message || "Only Super Admin and Facility Admin users can view audit logs."}</p>
        </div>
      `;
      return;
    }

    allAuditLogs = result.data || [];
    renderAuditLogs(allAuditLogs);
  } catch (error) {
    console.error("Audit logs error:", error);

    auditList.innerHTML = `
      <div class="patient-card">
        <h3>Backend connection failed</h3>
        <p>Make sure backend server is running on port 5000.</p>
      </div>
    `;
  }
}

function renderAuditLogs(logs) {
  const auditList = document.getElementById("auditList");

  if (!auditList) return;

  auditList.innerHTML = "";

  if (!logs || logs.length === 0) {
    auditList.innerHTML = `
      <div class="patient-card">
        <h3>No audit logs found</h3>
        <p>System activity will appear here after users interact with patient records, treatments, and facility access.</p>
      </div>
    `;
    return;
  }

  logs.forEach(function (log) {
    const userName = log.user?.fullName || "System / Unknown User";
    const userEmail = log.userEmail || log.user?.email || "No email";
    const userRole = log.user?.role || "Unknown Role";
    const dateText = log.createdAt ? new Date(log.createdAt).toLocaleString() : "No date";

    let actionClass = "audit-action";

    if ((log.action || "").toLowerCase().includes("deleted")) {
      actionClass = "audit-danger";
    }

    if ((log.action || "").toLowerCase().includes("created") || (log.action || "").toLowerCase().includes("logged in")) {
      actionClass = "audit-success";
    }

    const item = document.createElement("div");
    item.className = "record-item audit-search-item";

    item.setAttribute(
      "data-search",
      `${userName} ${userEmail} ${userRole} ${log.action} ${log.recordType} ${log.details} ${dateText}`.toLowerCase()
    );

    item.innerHTML = `
      <div class="record-avatar">${getInitials(userName)}</div>

      <div>
        <strong class="${actionClass}">${log.action || "Activity"}</strong>
        <p>${log.details || "No details available."}</p>

        <div class="audit-meta">
          <span>User: ${userName}</span>
          <span>Email: ${userEmail}</span>
          <span>Role: ${userRole}</span>
          <span>Type: ${log.recordType || "System"}</span>
          <span>Time: ${dateText}</span>
        </div>
      </div>

      <span class="tag blue">${log.recordType || "System"}</span>
    `;

    auditList.appendChild(item);
  });
}

function filterAuditLogs() {
  const searchValue = document.getElementById("auditSearch")?.value.toLowerCase() || "";

  const filtered = allAuditLogs.filter(function (log) {
    const text = `
      ${log.user?.fullName || ""}
      ${log.userEmail || ""}
      ${log.user?.email || ""}
      ${log.user?.role || ""}
      ${log.action || ""}
      ${log.recordType || ""}
      ${log.details || ""}
      ${log.createdAt || ""}
    `.toLowerCase();

    return text.includes(searchValue);
  });

  renderAuditLogs(filtered);
}
async function uploadFlowsheetFile() {
  const fileInput = document.getElementById("flowsheetFile");

  if (!fileInput || fileInput.files.length === 0) {
    alert("Please select a PDF or image file first.");
    return null;
  }

  const token = localStorage.getItem("db_token");

  if (!token) {
    alert("Please login first.");
    window.location.href = "login.html";
    return null;
  }

  const formData = new FormData();
  formData.append("file", fileInput.files[0]);

  try {
    const response = await fetch(`${API_BASE_URL}/uploads/treatment-file`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "File upload failed.");
      return null;
    }

    const uploadedFiles = JSON.parse(localStorage.getItem("uploaded_treatment_files") || "[]");
    uploadedFiles.push(result.data);

    localStorage.setItem("uploaded_treatment_files", JSON.stringify(uploadedFiles));

    const fileStatus = document.getElementById("fileStatus");

    if (fileStatus) {
      fileStatus.textContent = `Uploaded: ${result.data.fileName}`;
    }

    console.log("Uploaded files saved:", uploadedFiles);

    alert("File uploaded successfully and attached to this treatment draft.");

    return result.data;
  } catch (error) {
    console.error("Upload error:", error);
    alert("Backend connection failed during file upload.");
    return null;
  }
}

function getLoggedInUser() {
  const user = localStorage.getItem("db_user");

  if (!user) {
    return null;
  }

  try {
    return JSON.parse(user);
  } catch (error) {
    return null;
  }
}

function getUserRole() {
  const user = getLoggedInUser();
  return user?.role || "";
}

function applyRoleBasedUI() {
  const role = getUserRole();

  if (!role) return;

  const auditLinks = document.querySelectorAll('a[href="audit-logs.html"]');
  const exchangeLinks = document.querySelectorAll('a[href="exchange.html"]');

  const canViewAdminPages = role === "Super Admin" || role === "Facility Admin";

  if (!canViewAdminPages) {
    auditLinks.forEach(function (link) {
      link.style.display = "none";
    });

    exchangeLinks.forEach(function (link) {
      link.style.display = "none";
    });
  }

  const roleBadge = document.getElementById("userRoleBadge");

  if (roleBadge) {
    roleBadge.textContent = role;
  }
}

document.addEventListener("DOMContentLoaded", function () {
  applyRoleBasedUI();
});
function openPatientDetail(patientId) {
  localStorage.setItem("selected_patient_id", patientId);
  window.location.href = "patient-detail.html";
}

async function loadPatientDetail() {
  const detailBox = document.getElementById("patientDetailBox");
  const historyBox = document.getElementById("patientTreatmentHistory");

  if (!detailBox) return;

  const token = localStorage.getItem("db_token");
  const patientId = localStorage.getItem("selected_patient_id");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  if (!patientId) {
    detailBox.innerHTML = `
      <div class="panel">
        <h2>No patient selected</h2>
        <p>Please go back to Patients and select a patient profile.</p>
      </div>
    `;
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      detailBox.innerHTML = `
        <div class="panel">
          <h2>Unable to load patient</h2>
          <p>${result.message || "Please try again."}</p>
        </div>
      `;
      return;
    }

    const patient = result.data;

    const facilityName =
      patient.facilityName ||
      patient.facility?.name ||
      "No facility";

    localStorage.setItem(
      "selected_patient",
      JSON.stringify({
        patientId: patient._id,
        name: patient.name,
        mrn: patient.mrn,
        facility: facilityName
      })
    );

    renderPatientDetail(patient);
    loadPatientTreatmentHistory(patient.mrn);
  } catch (error) {
    console.error("Patient detail error:", error);

    detailBox.innerHTML = `
      <div class="panel">
        <h2>Backend connection failed</h2>
        <p>Make sure backend server is running on port 5000.</p>
      </div>
    `;

    if (historyBox) {
      historyBox.innerHTML = "";
    }
  }
}

function renderPatientDetail(patient) {
  const detailBox = document.getElementById("patientDetailBox");
  const title = document.getElementById("patientDetailTitle");
  const subtitle = document.getElementById("patientDetailSubtitle");

  if (!detailBox) return;

  const facilityName =
    patient.facilityName ||
    patient.facility?.name ||
    "No facility";

  const status = patient.status || "Active";
  const initials = getInitials(patient.name || "PT");

  const createdAt = patient.createdAt
    ? new Date(patient.createdAt).toLocaleString()
    : "Not available";

  const updatedAt = patient.updatedAt
    ? new Date(patient.updatedAt).toLocaleString()
    : "Not available";

  if (title) {
    title.textContent = patient.name || "Patient Detail";
  }

  if (subtitle) {
    subtitle.textContent = `MRN: ${patient.mrn || "N/A"} • ${facilityName}`;
  }

  detailBox.innerHTML = `
    <section class="panel profile-header-card">
      <div class="panel-head">
        <div>
          <span class="page-kicker">Patient Clinical Profile</span>
          <h2>${patient.name || "Unnamed Patient"}</h2>
          <p>MRN: ${patient.mrn || "N/A"} • Facility: ${facilityName}</p>
        </div>

        <div class="record-avatar">${initials}</div>
      </div>

      <div class="profile-badges">
        <span>${patient.primaryDiagnosis || "Diagnosis not added"}</span>
        <span>${patient.dialysisAccessType || "Access not added"}</span>
        <span>Status: ${status}</span>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Patient Information</h2>
          <p>Identity, diagnosis, access type, medication, allergies, and notes.</p>
        </div>

        <span class="status-pill green">${status}</span>
      </div>

      <div class="detail-grid">
        ${detailItem("Patient Name", patient.name)}
        ${detailItem("MRN / Patient ID", patient.mrn)}
        ${detailItem("DOB / Age", patient.dobOrAge)}
        ${detailItem("Facility", facilityName)}
        ${detailItem("Primary Diagnosis", patient.primaryDiagnosis)}
        ${detailItem("Dialysis Access Type", patient.dialysisAccessType)}
        ${detailItem("Current Medications", patient.currentMedications)}
        ${detailItem("Allergies", patient.allergies)}
        ${detailItem("Created At", createdAt)}
        ${detailItem("Updated At", updatedAt)}
      </div>

      ${detailItem("Clinical Notes", patient.clinicalNotes)}
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Care Documentation Scope</h2>
          <p>This patient profile can be used to start and review dialysis treatment records.</p>
        </div>

        <span class="status-pill blue">Ready</span>
      </div>

      <div class="feature-grid smaller">
        <div class="feature-card">
          <div class="feature-icon">🩺</div>
          <h3>Pre-Treatment</h3>
          <p>Document weight, BP, pulse, access condition, and assessment.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon">📋</div>
          <h3>MD Orders</h3>
          <p>Record duration, dialyzer, BFR, DFR, UF goal, heparin, and instructions.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon">⏱️</div>
          <h3>Monitoring</h3>
          <p>Track vitals, machine readings, symptoms, interventions, and notes.</p>
        </div>

        <div class="feature-card">
          <div class="feature-icon">🧾</div>
          <h3>Print Records</h3>
          <p>View and print one or all documented treatment records.</p>
        </div>
      </div>
    </section>
  `;
}

async function loadPatientTreatmentHistory(mrn) {
  const historyBox = document.getElementById("patientTreatmentHistory");

  if (!historyBox) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  historyBox.innerHTML = `
    <div class="patient-card">
      <h3>Loading treatment history...</h3>
      <p>Please wait.</p>
    </div>
  `;

  try {
    const response = await fetch(
      `${API_BASE_URL}/treatments?search=${encodeURIComponent(mrn || "")}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      historyBox.innerHTML = `
        <div class="patient-card">
          <h3>Unable to load history</h3>
          <p>${result.message || "Please try again."}</p>
        </div>
      `;
      return;
    }

    const treatments = result.data || [];

    historyBox.innerHTML = "";

    if (treatments.length === 0) {
      historyBox.innerHTML = `
        <div class="patient-card">
          <h3>No treatment history found</h3>
          <p>No saved treatment records are linked with this MRN yet.</p>
        </div>
      `;
      return;
    }

    treatments.forEach(function (treatment) {
      const initials = getInitials(treatment.patientName || "PT");

      const isLocked =
        treatment.isLocked === true ||
        treatment.status === "Locked" ||
        treatment.status === "Signed";

      const status = isLocked ? "Signed & Locked" : treatment.status || "Draft";
      const tagClass = isLocked ? "green" : getStatusTagClass(treatment.status || "Draft");

      const facilityName =
        treatment.facilityName ||
        treatment.facility?.name ||
        "No facility";

      const dateText = treatment.treatmentDate
        ? new Date(treatment.treatmentDate).toLocaleDateString()
        : "No date";

      const duration = treatment.doctorOrders?.duration || "Duration not added";
      const ufGoal = treatment.doctorOrders?.ufGoal || "UF goal not added";
      const outcome =
        treatment.postTreatmentResult?.treatmentOutcome ||
        "Outcome not added";

      const item = document.createElement("div");
      item.className = "record-item";

      item.innerHTML = `
        <div class="record-avatar">${initials}</div>

        <div>
          <strong>${treatment.patientName || "Unnamed Patient"}</strong>
          <p>MRN: ${treatment.mrn || "N/A"} • ${facilityName}</p>

          <div class="patient-meta">
            <span>Date: ${dateText}</span>
            <span>Duration: ${duration}</span>
            <span>UF Goal: ${ufGoal}</span>
            <span>Outcome: ${outcome}</span>
          </div>
        </div>

        <div class="record-actions">
          <span class="tag ${tagClass}">${status}</span>

          <button class="secondary-btn small-btn" onclick="openTreatmentDetail('${treatment._id}')">
            View
          </button>

          ${
            !isLocked
              ? `
                <button class="primary-btn small-btn" onclick="resumeTreatmentDraft('${treatment._id}')">
                  Resume
                </button>
              `
              : `
                <button class="dark-btn small-btn" disabled>
                  Locked
                </button>
              `
          }
        </div>
      `;

      historyBox.appendChild(item);
    });

    setTimeout(function () {
      applyActionPermissions();
    }, 200);
  } catch (error) {
    console.error("Patient treatment history error:", error);

    historyBox.innerHTML = `
      <div class="patient-card">
        <h3>Backend connection failed</h3>
        <p>Make sure backend server is running on port 5000.</p>
      </div>
    `;
  }
}

function startTreatmentFromDetail() {
  const selectedPatient = localStorage.getItem("selected_patient");

  if (!selectedPatient) {
    alert("Patient data not loaded yet.");
    return;
  }

  window.location.href = "treatment.html";
}



async function openEditPatient(patientId) {
  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Unable to load patient.");
      return;
    }

    const patient = result.data;

    document.getElementById("editPatientId").value = patient._id || "";
    document.getElementById("editPatientName").value = patient.name || "";
    document.getElementById("editPatientMrn").value = patient.mrn || "";
    document.getElementById("editPatientDob").value = patient.dobOrAge || "";
    document.getElementById("editPatientFacility").value = patient.facility || "";
    document.getElementById("editPatientDiagnosis").value = patient.primaryDiagnosis || "";
    document.getElementById("editPatientAccess").value = patient.dialysisAccessType || "";
    document.getElementById("editPatientMedication").value = patient.currentMedications || "";
    document.getElementById("editPatientAllergies").value = patient.allergies || "";
    document.getElementById("editPatientNotes").value = patient.clinicalNotes || "";

    const panel = document.getElementById("editPatientPanel");

    if (panel) {
      panel.style.display = "block";
      panel.scrollIntoView({ behavior: "smooth" });
    }
  } catch (error) {
    console.error("Open edit patient error:", error);
    alert("Backend connection failed while loading patient.");
  }
}

function closeEditPatient() {
  const panel = document.getElementById("editPatientPanel");

  if (panel) {
    panel.style.display = "none";
  }
}

async function updatePatient(event) {
  event.preventDefault();

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const patientId = document.getElementById("editPatientId").value;

  if (!patientId) {
    alert("Patient ID missing.");
    return;
  }

  const updatedPatient = {
    name: document.getElementById("editPatientName").value.trim(),
    mrn: document.getElementById("editPatientMrn").value.trim(),
    dobOrAge: document.getElementById("editPatientDob").value.trim(),
    facility: document.getElementById("editPatientFacility").value.trim(),
    primaryDiagnosis: document.getElementById("editPatientDiagnosis").value.trim(),
    dialysisAccessType: document.getElementById("editPatientAccess").value.trim(),
    currentMedications: document.getElementById("editPatientMedication").value.trim(),
    allergies: document.getElementById("editPatientAllergies").value.trim(),
    clinicalNotes: document.getElementById("editPatientNotes").value.trim()
  };

  if (!updatedPatient.name || !updatedPatient.mrn || !updatedPatient.facility) {
    alert("Patient name, MRN, and facility are required.");
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(updatedPatient)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to update patient.");
      return;
    }

    alert("Patient updated successfully.");

    closeEditPatient();
    renderPatients();
  } catch (error) {
    console.error("Update patient error:", error);
    alert("Backend connection failed while updating patient.");
  }
}

async function deletePatient(patientId) {
  const confirmDelete = confirm(
    "Are you sure you want to delete this patient record? This action cannot be undone."
  );

  if (!confirmDelete) {
    return;
  }

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to delete patient.");
      return;
    }

    alert("Patient deleted successfully.");
    renderPatients();
  } catch (error) {
    console.error("Delete patient error:", error);
    alert("Backend connection failed while deleting patient.");
  }
}



function getTreatmentDraftId() {
  return localStorage.getItem("current_treatment_draft_id");
}

function setTreatmentDraftId(id) {
  localStorage.setItem("current_treatment_draft_id", id);
}

function clearTreatmentDraftId() {
  localStorage.removeItem("current_treatment_draft_id");
}

function getCurrentTreatmentPayload(statusValue = "Draft") {
  const selectedPatientRaw = localStorage.getItem("selected_patient");
  const selectedPatient = selectedPatientRaw ? JSON.parse(selectedPatientRaw) : null;

  return {
    patient: selectedPatient?.patientId || undefined,

    patientName: document.getElementById("tPatientName")?.value.trim() || "",
    mrn: document.getElementById("tMrn")?.value.trim() || "",
    facility: document.getElementById("tFacility")?.value.trim() || "",
    treatingStaff: document.getElementById("tStaff")?.value.trim() || "",
    treatmentDate: document.getElementById("tDate")?.value || new Date(),

    doctorOrders: {
      duration: document.getElementById("duration")?.value.trim() || "",
      dialyzer: document.getElementById("dialyzer")?.value.trim() || "",
      bfrOrder: document.getElementById("bfrOrder")?.value.trim() || "",
      dfrOrder: document.getElementById("dfrOrder")?.value.trim() || "",
      ufGoal: document.getElementById("ufGoal")?.value.trim() || "",
      heparin: document.getElementById("heparin")?.value.trim() || "",
      doctorInstructions: document.getElementById("doctorInstructions")?.value.trim() || ""
    },

    preTreatmentAssessment: {
      preWeight: document.getElementById("preWeight")?.value.trim() || "",
      preBP: document.getElementById("preBP")?.value.trim() || "",
      prePulse: document.getElementById("prePulse")?.value.trim() || "",
      accessCondition: document.getElementById("accessCondition")?.value.trim() || "",
      chiefComplaint: document.getElementById("chiefComplaint")?.value.trim() || "",
      breathSounds: document.getElementById("breathSounds")?.value.trim() || "",
      cardiacRhythm: document.getElementById("cardiacRhythm")?.value.trim() || ""
    },

    safetyChecks: {
      chlorine: document.getElementById("chlorine")?.value.trim() || "",
      machineTemp: document.getElementById("machineTemp")?.value.trim() || "",
      conductivity: document.getElementById("conductivity")?.value.trim() || "",
      ph: document.getElementById("ph")?.value.trim() || "",
      machineChecked: getCheckboxValue(0),
      accessVerified: getCheckboxValue(1),
      emergencyEquipmentReady: getCheckboxValue(2),
      patientIdentityConfirmed: getCheckboxValue(3)
    },

    monitoringRows: collectMonitoringRows(),

    uploadedFiles: JSON.parse(localStorage.getItem("uploaded_treatment_files") || "[]"),

    postTreatmentResult: {
      postWeight: document.getElementById("postWeight")?.value.trim() || "",
      postBP: document.getElementById("postBP")?.value.trim() || "",
      treatmentOutcome: document.getElementById("treatmentOutcome")?.value.trim() || "",
      doctorReview: document.getElementById("doctorReview")?.value.trim() || "",
      patientResponse: document.getElementById("patientResponse")?.value.trim() || "",
      complications: document.getElementById("complications")?.value.trim() || "",
      recommendations: document.getElementById("recommendations")?.value.trim() || ""
    },

    signOff: {
      initials: document.getElementById("initials")?.value.trim() || "",
      signatureName: document.getElementById("signatureName")?.value.trim() || "",
      finalNotes: document.getElementById("finalNotes")?.value.trim() || ""
    },

    status: statusValue,
    isLocked: statusValue === "Locked"
  };
}
let autosaveTimer = null;

function scheduleBackendAutosave() {
  clearTimeout(autosaveTimer);

  autosaveTimer = setTimeout(function () {
    autoSaveTreatmentToBackend();
  }, 1200);
}

async function autoSaveTreatmentToBackend() {
  const token = localStorage.getItem("db_token");

  if (!token) return;

  const patientName = document.getElementById("tPatientName")?.value.trim();
  const mrn = document.getElementById("tMrn")?.value.trim();
  const facility = document.getElementById("tFacility")?.value.trim();

  if (!patientName || !mrn || !facility) {
    return;
  }

  const payload = getCurrentTreatmentPayload("Draft");
  let draftId = getTreatmentDraftId();

  try {
    let response;

    if (!draftId) {
      response = await fetch(`${API_BASE_URL}/treatments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setTreatmentDraftId(result.data._id);

        const sidebarSave = document.getElementById("sidebarSave");
        const saveStatus = document.getElementById("saveStatus");

        if (sidebarSave) sidebarSave.textContent = "Draft Saved";
        if (saveStatus) saveStatus.textContent = "Draft saved to database";
      }

      return;
    }

    response = await fetch(`${API_BASE_URL}/treatments/${draftId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (response.ok && result.success) {
      const now = new Date().toLocaleTimeString();

      const sidebarSave = document.getElementById("sidebarSave");
      const saveStatus = document.getElementById("saveStatus");

      if (sidebarSave) sidebarSave.textContent = "Saved";
      if (saveStatus) saveStatus.textContent = "Saved to database " + now;
    }
  } catch (error) {
    console.error("Backend autosave failed:", error);

    const saveStatus = document.getElementById("saveStatus");

    if (saveStatus) {
      saveStatus.textContent = "Autosave failed";
    }
  }
}



function resumeTreatmentDraft(treatmentId) {
  if (!treatmentId) {
    alert("Treatment draft ID missing.");
    return;
  }

  localStorage.setItem("resume_treatment_id", treatmentId);
  localStorage.setItem("current_treatment_draft_id", treatmentId);

  window.location.href = "treatment.html";
}

async function loadTreatmentDraftFromBackend() {
  const token = localStorage.getItem("db_token");
  const resumeId = localStorage.getItem("resume_treatment_id");

  if (!resumeId) {
    return false;
  }

  if (!token) {
    window.location.href = "login.html";
    return false;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/treatments/${resumeId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Unable to load treatment draft.");
      localStorage.removeItem("resume_treatment_id");
      return false;
    }

    const treatment = result.data;

    if (treatment.isLocked || treatment.status === "Locked") {
      alert("This treatment record is locked and cannot be resumed.");
      localStorage.removeItem("resume_treatment_id");
      clearTreatmentDraftId();
      window.location.href = "records.html";
      return false;
    }

    setTreatmentDraftId(treatment._id);

    setInputValue("tPatientName", treatment.patientName || "");
    setInputValue("tMrn", treatment.mrn || "");
    setInputValue("tFacility", treatment.facility || "");
    setInputValue("tStaff", treatment.treatingStaff || "");

    if (treatment.treatmentDate) {
      const dateInput = document.getElementById("tDate");
      if (dateInput) {
        dateInput.value = new Date(treatment.treatmentDate).toISOString().split("T")[0];
      }
    }

    const orders = treatment.doctorOrders || {};
    setInputValue("duration", orders.duration || "");
    setInputValue("dialyzer", orders.dialyzer || "");
    setInputValue("bfrOrder", orders.bfrOrder || "");
    setInputValue("dfrOrder", orders.dfrOrder || "");
    setInputValue("ufGoal", orders.ufGoal || "");
    setInputValue("heparin", orders.heparin || "");
    setInputValue("doctorInstructions", orders.doctorInstructions || "");

    const pre = treatment.preTreatmentAssessment || {};
    setInputValue("preWeight", pre.preWeight || "");
    setInputValue("preBP", pre.preBP || "");
    setInputValue("prePulse", pre.prePulse || "");
    setInputValue("accessCondition", pre.accessCondition || "");
    setInputValue("chiefComplaint", pre.chiefComplaint || "");
    setInputValue("breathSounds", pre.breathSounds || "");
    setInputValue("cardiacRhythm", pre.cardiacRhythm || "");

    const safety = treatment.safetyChecks || {};
    setInputValue("chlorine", safety.chlorine || "");
    setInputValue("machineTemp", safety.machineTemp || "");
    setInputValue("conductivity", safety.conductivity || "");
    setInputValue("ph", safety.ph || "");

    const checkboxes = document.querySelectorAll(".check-grid input[type='checkbox']");
    if (checkboxes[0]) checkboxes[0].checked = safety.machineChecked || false;
    if (checkboxes[1]) checkboxes[1].checked = safety.accessVerified || false;
    if (checkboxes[2]) checkboxes[2].checked = safety.emergencyEquipmentReady || false;
    if (checkboxes[3]) checkboxes[3].checked = safety.patientIdentityConfirmed || false;

    const post = treatment.postTreatmentResult || {};
    setInputValue("postWeight", post.postWeight || "");
    setInputValue("postBP", post.postBP || "");
    setInputValue("treatmentOutcome", post.treatmentOutcome || "");
    setInputValue("doctorReview", post.doctorReview || "");
    setInputValue("patientResponse", post.patientResponse || "");
    setInputValue("complications", post.complications || "");
    setInputValue("recommendations", post.recommendations || "");

    const sign = treatment.signOff || {};
    setInputValue("initials", sign.initials || "");
    setInputValue("signatureName", sign.signatureName || "");
    setInputValue("finalNotes", sign.finalNotes || "");

    localStorage.setItem(
      "selected_patient",
      JSON.stringify({
        patientId: treatment.patient?._id || treatment.patient || "",
        name: treatment.patientName || "",
        mrn: treatment.mrn || "",
        facility: treatment.facility || ""
      })
    );

    localStorage.setItem(
      "uploaded_treatment_files",
      JSON.stringify(treatment.uploadedFiles || [])
    );

    loadMonitoringRowsToTable(treatment.monitoringRows || []);

    const saveStatus = document.getElementById("saveStatus");
    const sidebarSave = document.getElementById("sidebarSave");

    if (saveStatus) {
      saveStatus.textContent = "Draft loaded from database";
    }

    if (sidebarSave) {
      sidebarSave.textContent = "Draft Loaded";
    }

    localStorage.removeItem("resume_treatment_id");

    return true;
  } catch (error) {
    console.error("Load backend draft error:", error);
    alert("Backend connection failed while loading draft.");
    return false;
  }
}

function loadMonitoringRowsToTable(rows) {
  const flowRows = document.getElementById("flowRows");

  if (!flowRows) {
    return;
  }

  flowRows.innerHTML = "";

  if (!rows || rows.length === 0) {
    addFlowRow();
    return;
  }

  rows.forEach(function (rowData) {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td><input type="time" value="${rowData.time || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="BP" value="${rowData.bp || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="Pulse" value="${rowData.pulse || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="AP" value="${rowData.ap || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="VP" value="${rowData.vp || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="TMP" value="${rowData.tmp || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="BFR" value="${rowData.bfr || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="DFR" value="${rowData.dfr || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="UF Rate" value="${rowData.ufRate || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="UF Removed" value="${rowData.ufRemoved || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="Symptoms" value="${rowData.symptoms || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="Intervention" value="${rowData.intervention || ""}" onchange="autoSaveTreatment()" /></td>
      <td><input placeholder="Notes" value="${rowData.notes || ""}" onchange="autoSaveTreatment()" /></td>
    `;

    flowRows.appendChild(row);
  });
}



/* =========================
   AUTO LOGOUT SECURITY
========================= */

let inactivityTimer;

// 15 minutes = 15 * 60 * 1000
const INACTIVITY_LIMIT = 15 * 60 * 1000;
function resetInactivityTimer() {
  const publicPages = ["index.html", "login.html", ""];
  const currentPage = window.location.pathname.split("/").pop();

  if (publicPages.includes(currentPage)) {
    return;
  }

  clearTimeout(inactivityTimer);

  inactivityTimer = setTimeout(function () {
    alert("You have been logged out due to inactivity for security reasons.");
    logoutUser();
  }, INACTIVITY_LIMIT);
}

function startInactivityWatcher() {
  const publicPages = ["index.html", "login.html", ""];
  const currentPage = window.location.pathname.split("/").pop();

  if (publicPages.includes(currentPage)) {
    return;
  }

  const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];

  events.forEach(function (eventName) {
    document.addEventListener(eventName, resetInactivityTimer);
  });

  resetInactivityTimer();
}

document.addEventListener("DOMContentLoaded", function () {
  startInactivityWatcher();
});


/* =========================
   ROLE-BASED FRONTEND UI
========================= */

function getLoggedInUser() {
  const user = localStorage.getItem("db_user");

  if (!user) {
    return null;
  }

  try {
    return JSON.parse(user);
  } catch (error) {
    return null;
  }
}

function getUserRole() {
  const user = getLoggedInUser();
  return user?.role || "";
}

function canAccessAdminPages(role) {
  return role === "Super Admin" || role === "Facility Admin";
}

function canManagePatients(role) {
  return (
    role === "Super Admin" ||
    role === "Facility Admin" ||
    role === "Doctor" ||
    role === "Nurse"
  );
}

function canCreateTreatment(role) {
  return (
    role === "Super Admin" ||
    role === "Facility Admin" ||
    role === "Doctor" ||
    role === "Nurse" ||
    role === "Dialysis Technician"
  );
}


function applyRoleBasedUI() {
  const role = getUserRole();

  if (!role) {
    return;
  }

  const roleBadges = document.querySelectorAll("#userRoleBadge");

  roleBadges.forEach(function (badge) {
    badge.textContent = role;
  });

  const auditLinks = document.querySelectorAll('a[href="audit-logs.html"]');
  const exchangeLinks = document.querySelectorAll('a[href="exchange.html"]');
  const treatmentLinks = document.querySelectorAll('a[href="treatment.html"]');
  const adminApprovalLinks = document.querySelectorAll('a[href="admin-approvals.html"]');
const userManagementLinks = document.querySelectorAll('a[href="user-management.html"]');

  if (role !== "Super Admin") {
  adminApprovalLinks.forEach(function (link) {
    link.style.display = "none";
  });
  userManagementLinks.forEach(function (link) {
  link.style.display = "none";
});
}

  if (!canAccessAdminPages(role)) {
    auditLinks.forEach(function (link) {
      link.style.display = "none";
    });

    exchangeLinks.forEach(function (link) {
      link.style.display = "none";
    });
  }

  if (!canCreateTreatment(role)) {
    treatmentLinks.forEach(function (link) {
      link.style.display = "none";
    });
  }

  const addPatientForms = document.querySelectorAll(".patient-form");
  const deleteButtons = document.querySelectorAll(".danger-btn");

  if (!canManagePatients(role)) {
    addPatientForms.forEach(function (form) {
      form.style.display = "none";
    });
  }

  if (!canAccessAdminPages(role)) {
    deleteButtons.forEach(function (button) {
      button.style.display = "none";
    });
  }
}

document.addEventListener("DOMContentLoaded", function () {
  applyRoleBasedUI();
});


/* =========================
   PUBLIC SIGNUP
========================= */

async function signupUser(event) {
  event.preventDefault();

  const messageBox = document.getElementById("signupMessage");
  const hipaaAgreement = document.getElementById("signupHipaaAgreement");

  if (messageBox) {
    messageBox.className = "form-message";
    messageBox.textContent = "";
  }

  if (!hipaaAgreement || !hipaaAgreement.checked) {
    if (messageBox) {
      messageBox.className = "form-message error";
      messageBox.textContent =
        "HIPAA/privacy guideline agreement is required before signup.";
    } else {
      alert("Please agree to the HIPAA/privacy guidelines before submitting.");
    }

    return;
  }

  const signupData = {
    fullName: document.getElementById("signupFullName").value.trim(),
    email: document.getElementById("signupEmail").value.trim(),
    password: document.getElementById("signupPassword").value.trim(),
    role: document.getElementById("signupRole").value,
    facilityName: document.getElementById("signupFacilityName").value.trim(),
    phone: document.getElementById("signupPhone").value.trim(),
    country: document.getElementById("signupCountry").value.trim(),
    state: document.getElementById("signupState").value.trim(),
    facilityType: document.getElementById("signupFacilityType").value,
    staffCount: document.getElementById("signupStaffCount").value,
    signupReason: document.getElementById("signupReason").value.trim(),

    hipaaAgreementAccepted: hipaaAgreement.checked === true,
    hipaaAgreementAcceptedAt: new Date().toISOString()
  };

  if (
    !signupData.fullName ||
    !signupData.email ||
    !signupData.password ||
    !signupData.role ||
    !signupData.facilityName
  ) {
    if (messageBox) {
      messageBox.className = "form-message error";
      messageBox.textContent =
        "Full name, email, password, role, and facility name are required.";
    }
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(signupData)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      if (messageBox) {
        messageBox.className = "form-message error";
        messageBox.textContent = result.message || "Signup request failed.";
      }
      return;
    }

    if (messageBox) {
      messageBox.className = "form-message success";
      messageBox.textContent =
        result.message ||
        "Signup request submitted successfully. After admin approval, you will receive an email and then you can login.";
    }

    event.target.reset();
  } catch (error) {
    console.error("Signup error:", error);

    if (messageBox) {
      messageBox.className = "form-message error";
      messageBox.textContent =
        "Backend connection failed. Make sure backend server is running.";
    }
  }
}

/* =========================
   ADMIN APPROVALS
========================= */

let allPendingUsers = [];

async function loadPendingUsers() {
  const list = document.getElementById("pendingUsersList");

  if (!list) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  list.innerHTML = `
    <div class="patient-card">
      <h3>Loading pending requests...</h3>
      <p>Please wait.</p>
    </div>
  `;

  try {
    const response = await fetch(`${API_BASE_URL}/admin/pending-users`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      list.innerHTML = `
        <div class="patient-card">
          <h3>Unable to load requests</h3>
          <p>${result.message || "Only Super Admin can view signup requests."}</p>
        </div>
      `;
      return;
    }

    allPendingUsers = result.data || [];
    renderPendingUsers(allPendingUsers);
  } catch (error) {
    console.error("Pending users error:", error);

    list.innerHTML = `
      <div class="patient-card">
        <h3>Backend connection failed</h3>
        <p>Make sure backend server is running on port 5000.</p>
      </div>
    `;
  }
}

function renderPendingUsers(users) {
  const list = document.getElementById("pendingUsersList");

  if (!list) return;

  list.innerHTML = "";

  if (!users || users.length === 0) {
    list.innerHTML = `
      <div class="patient-card">
        <h3>No pending signup requests</h3>
        <p>New facility signup requests will appear here.</p>
      </div>
    `;
    return;
  }

  users.forEach(function (user) {
    const facility = user.facility || {};

    const card = document.createElement("div");
    card.className = "admin-user-card";

    const searchText = `
      ${user.fullName || ""}
      ${user.email || ""}
      ${user.role || ""}
      ${user.facilityName || ""}
      ${facility.name || ""}
      ${user.country || ""}
      ${user.state || ""}
      ${user.facilityType || ""}
    `.toLowerCase();

    card.setAttribute("data-search", searchText);

    card.innerHTML = `
      <h3>${user.fullName || "Unnamed User"}</h3>
      <p>${user.email || "No email"} • ${user.role || "No role"}</p>

      <div class="admin-user-meta">
        <span>Facility: ${user.facilityName || facility.name || "Not added"}</span>
        <span>Status: ${user.status || "Pending"}</span>
        <span>Phone: ${user.phone || "Not added"}</span>
        <span>Country: ${user.country || "Not added"}</span>
        <span>State: ${user.state || "Not added"}</span>
        <span>Facility Type: ${user.facilityType || "Not added"}</span>
        <span>Staff Count: ${user.staffCount || "Not added"}</span>
        <span>Requested: ${user.createdAt ? new Date(user.createdAt).toLocaleString() : "No date"}</span>
      </div>

      <div class="detail-item" style="margin-top: 14px;">
        <span>Signup Reason</span>
        <strong>${user.signupReason || "Not added"}</strong>
      </div>

      <div class="admin-actions">
        <button class="primary-btn" onclick="approvePendingUser('${user._id}')">
          Approve + Start 3-Day Trial
        </button>

        <button class="reject-btn" onclick="rejectPendingUser('${user._id}')">
          Reject
        </button>
      </div>
    `;

    list.appendChild(card);
  });
}

function filterApprovalRequests() {
  const searchValue = document.getElementById("approvalSearch")?.value.toLowerCase() || "";
  const cards = document.querySelectorAll(".admin-user-card");

  cards.forEach(function (card) {
    const text = card.getAttribute("data-search") || "";

    if (text.includes(searchValue)) {
      card.style.display = "block";
    } else {
      card.style.display = "none";
    }
  });
}

async function approvePendingUser(userId) {
  const confirmApprove = confirm(
    "Approve this user and start the 3-day free trial for their facility?"
  );

  if (!confirmApprove) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/approve`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to approve user.");
      return;
    }

    alert(result.message || "User approved successfully.");
    loadPendingUsers();
  } catch (error) {
    console.error("Approve user error:", error);
    alert("Backend connection failed while approving user.");
  }
}

async function rejectPendingUser(userId) {
  const reason = prompt("Enter rejection reason:");

  if (reason === null) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/reject`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        reason: reason || "Rejected by admin."
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to reject user.");
      return;
    }

    alert(result.message || "User rejected successfully.");
    loadPendingUsers();
  } catch (error) {
    console.error("Reject user error:", error);
    alert("Backend connection failed while rejecting user.");
  }
}
/* =========================
   USER MANAGEMENT
========================= */

let allSystemUsers = [];

async function loadAllUsers() {
  const list = document.getElementById("allUsersList");

  if (!list) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  list.innerHTML = `
    <div class="patient-card">
      <h3>Loading users...</h3>
      <p>Please wait while user accounts load.</p>
    </div>
  `;

  try {
    const response = await fetch(`${API_BASE_URL}/admin/users`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      list.innerHTML = `
        <div class="patient-card">
          <h3>Unable to load users</h3>
          <p>${result.message || "Only Super Admin can view user management."}</p>
        </div>
      `;
      return;
    }

    allSystemUsers = result.data || [];

    updateUserManagementStats(allSystemUsers);
    renderAllUsers(allSystemUsers);
  } catch (error) {
    console.error("Load users error:", error);

    list.innerHTML = `
      <div class="patient-card">
        <h3>Backend connection failed</h3>
        <p>Make sure backend server is running on port 5000.</p>
      </div>
    `;
  }
}

function updateUserManagementStats(users) {
  const totalUsers = users.length;

  const pendingUsers = users.filter(function (user) {
    return user.status === "Pending";
  }).length;

  const activeUsers = users.filter(function (user) {
    return user.status === "Active";
  }).length;

  const facilityNames = new Set();

  users.forEach(function (user) {
    if (user.facilityName) {
      facilityNames.add(user.facilityName.toLowerCase());
    } else if (user.facility?.name) {
      facilityNames.add(user.facility.name.toLowerCase());
    }
  });

  setDashboardNumber("totalUsersCount", totalUsers);
  setDashboardNumber("pendingUsersCount", pendingUsers);
  setDashboardNumber("activeUsersCount", activeUsers);
  setDashboardNumber("facilityUsersCount", facilityNames.size);
}

function renderAllUsers(users) {
  const list = document.getElementById("allUsersList");

  if (!list) return;

  list.innerHTML = "";

  if (!users || users.length === 0) {
    list.innerHTML = `
      <div class="patient-card">
        <h3>No users found</h3>
        <p>Registered user accounts will appear here.</p>
      </div>
    `;
    return;
  }

  users.forEach(function (user) {
    const facility = user.facility || {};
    const facilityName = user.facilityName || facility.name || "No facility";
    const facilityStatus = facility.status || "No facility status";
    const trialEndsAt = facility.trialEndsAt
      ? new Date(facility.trialEndsAt).toLocaleString()
      : "Not started";

    const createdAt = user.createdAt
      ? new Date(user.createdAt).toLocaleString()
      : "No date";

    const lastLoginAt = user.lastLoginAt
      ? new Date(user.lastLoginAt).toLocaleString()
      : "Never logged in";

    const statusClass = getUserStatusClass(user.status);
    const facilityStatusClass = getFacilityStatusClass(facilityStatus);

    const searchText = `
      ${user.fullName || ""}
      ${user.email || ""}
      ${user.role || ""}
      ${user.status || ""}
      ${facilityName}
      ${facilityStatus}
      ${user.country || ""}
      ${user.state || ""}
      ${user.facilityType || ""}
    `.toLowerCase();

    const card = document.createElement("div");
    card.className = "user-management-card user-search-card";
    card.setAttribute("data-search", searchText);

    card.innerHTML = `
      <div class="patient-card-head">
        <div>
          <strong>${user.fullName || "Unnamed User"}</strong>
          <p>${user.email || "No email"} • ${user.role || "No role"}</p>
        </div>
        <div class="record-avatar">${getInitials(user.fullName || "US")}</div>
      </div>

      <div class="user-status-row">
        <span class="${statusClass}">User: ${user.status || "Unknown"}</span>
        <span class="${facilityStatusClass}">Facility: ${facilityStatus}</span>
        <span>Clinic: ${facilityName}</span>
        <span>Country: ${user.country || "Not added"}</span>
        <span>State: ${user.state || "Not added"}</span>
        <span>Facility Type: ${user.facilityType || "Not added"}</span>
      </div>

  <div class="admin-user-meta">
  <span>Phone: ${user.phone || "Not added"}</span>
  <span>Staff Count: ${user.staffCount || "Not added"}</span>
  <span>Created: ${createdAt}</span>
  <span>Last Login: ${lastLoginAt}</span>
  <span>Trial Ends: ${trialEndsAt}</span>
  <span>Plan: ${facility.plan || "None"}</span>
</div>

${
  facility && facility._id
    ? `
      <div class="admin-actions">
        <button class="primary-btn" onclick="openActivatePlanModal('${facility._id}', '${facilityName.replace(/'/g, "\\'")}')">
          Activate Plan
        </button>
      </div>
    `
    : ""
}
    `;

    list.appendChild(card);
  });
}

function filterAllUsers() {
  const searchValue = document.getElementById("userSearch")?.value.toLowerCase() || "";
  const cards = document.querySelectorAll(".user-search-card");

  cards.forEach(function (card) {
    const text = card.getAttribute("data-search") || "";

    if (text.includes(searchValue)) {
      card.style.display = "block";
    } else {
      card.style.display = "none";
    }
  });
}

function getUserStatusClass(status) {
  const value = String(status || "").toLowerCase();

  if (value.includes("active")) return "status-active";
  if (value.includes("pending")) return "status-pending";
  if (value.includes("rejected")) return "status-rejected";
  if (value.includes("suspended")) return "status-suspended";

  return "";
}

function getFacilityStatusClass(status) {
  const value = String(status || "").toLowerCase();

  if (value.includes("trial")) return "status-trial";
  if (value.includes("active")) return "status-active";
  if (value.includes("pending")) return "status-pending";
  if (value.includes("expired")) return "status-rejected";
  if (value.includes("blocked")) return "status-suspended";

  return "";
}
/* =========================
   SUBSCRIPTION PLANS
========================= */

function selectPlan(planName) {
  localStorage.setItem("selected_subscription_plan", planName);

  if (planName === "Enterprise") {
    alert("Enterprise request selected. Payment/contact workflow will be connected later.");
    return;
  }

  alert(
    `${planName} plan selected. Payment gateway will be connected in the next phase.`
  );
}
/* =========================
   FACILITY PLAN ACTIVATION UI
========================= */

function openActivatePlanModal(facilityId, facilityName) {
  const modal = document.getElementById("planModalOverlay");
  const facilityInput = document.getElementById("activateFacilityId");
  const facilityText = document.getElementById("planFacilityName");

  if (!modal || !facilityInput || !facilityText) {
    alert("Plan activation modal is missing from this page.");
    return;
  }

  facilityInput.value = facilityId;
  facilityText.textContent = `Select a subscription plan for: ${facilityName}`;

  modal.style.display = "flex";
}

function closeActivatePlanModal() {
  const modal = document.getElementById("planModalOverlay");

  if (modal) {
    modal.style.display = "none";
  }
}

async function activateFacilityPlanFromUI(planName) {
  const token = localStorage.getItem("db_token");
  const facilityId = document.getElementById("activateFacilityId")?.value;

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  if (!facilityId) {
    alert("Facility ID missing.");
    return;
  }

  const confirmActivation = confirm(
    `Activate ${planName} plan for this facility?`
  );

  if (!confirmActivation) {
    return;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/admin/facilities/${facilityId}/activate-plan`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          plan: planName
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to activate plan.");
      return;
    }

    alert(result.message || `${planName} plan activated successfully.`);

    closeActivatePlanModal();
    loadAllUsers();
  } catch (error) {
    console.error("Activate plan error:", error);
    alert("Backend connection failed while activating plan.");
  }
}
/* =========================
   DASHBOARD SUBSCRIPTION STATUS
========================= */

function loadDashboardSubscriptionStatus() {
  const user = getLoggedInUser ? getLoggedInUser() : null;

  if (!user) {
    return;
  }

  const facilityName = user.facilityName || "Not available";
  const facilityStatus = user.facilityStatus || "Not available";
  const plan = user.plan || user.facilityPlan || "Free Trial";
  const trialEndsAt = user.trialEndsAt
    ? new Date(user.trialEndsAt).toLocaleString()
    : "Not started / Not available";

  const fullName = user.fullName || user.email || "Not available";
  const role = user.role || "Not available";

  setTextIfExists("dashFacilityName", facilityName);
  setTextIfExists("dashFacilityStatus", facilityStatus);
  setTextIfExists("dashFacilityPlan", plan);
  setTextIfExists("dashTrialEndsAt", trialEndsAt);
  setTextIfExists("dashLoggedUser", fullName);
  setTextIfExists("dashUserRole", role);

  const pill = document.getElementById("subscriptionStatusPill");

  if (pill) {
    pill.textContent = facilityStatus;

    pill.classList.remove("green", "yellow", "blue");

    if (String(facilityStatus).toLowerCase().includes("active")) {
      pill.classList.add("green");
    } else if (String(facilityStatus).toLowerCase().includes("trial")) {
      pill.classList.add("blue");
    } else {
      pill.classList.add("yellow");
    }
  }
}

function setTextIfExists(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value;
  }
}
/* =========================
   SECURE EXCHANGE REQUESTS
========================= */

async function createExchangeRequest(event) {
  event.preventDefault();

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const payload = {
    hipaaAgreementAccepted: true,
hipaaAgreementAcceptedAt: new Date().toISOString(),
    patientName: document.getElementById("exchangePatientName").value.trim(),
    mrn: document.getElementById("exchangeMrn").value.trim(),
    accessLevel: document.getElementById("exchangeAccessLevel").value,
    reason: document.getElementById("exchangeReason").value.trim()
    
  };

  if (!payload.patientName || !payload.mrn || !payload.reason) {
    alert("Patient name, MRN, and reason are required.");
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/exchange/requests`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to submit exchange request.");
      return;
    }

    alert(result.message || "Secure exchange request submitted successfully.");

    event.target.reset();
    loadExchangeRequests();
  } catch (error) {
    console.error("Create exchange request error:", error);
    alert("Backend connection failed while submitting exchange request.");
  }
}

async function loadExchangeRequests() {
  const list = document.getElementById("exchangeRequestList");

  if (!list) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const searchValue = document.getElementById("exchangeSearch")?.value.trim() || "";

  list.innerHTML = `
    <div class="patient-card">
      <h3>Loading secure exchange requests...</h3>
      <p>Please wait.</p>
    </div>
  `;

  try {
    const response = await fetch(
      `${API_BASE_URL}/exchange/requests?search=${encodeURIComponent(searchValue)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      list.innerHTML = `
        <div class="patient-card">
          <h3>Unable to load exchange requests</h3>
          <p>${result.message || "Please try again."}</p>
        </div>
      `;
      return;
    }

    renderExchangeRequests(result.data || []);
  } catch (error) {
    console.error("Load exchange requests error:", error);

    list.innerHTML = `
      <div class="patient-card">
        <h3>Backend connection failed</h3>
        <p>Make sure backend server is running.</p>
      </div>
    `;
  }
}

function renderExchangeRequests(requests) {
  const list = document.getElementById("exchangeRequestList");

  if (!list) return;

  list.innerHTML = "";

  if (!requests.length) {
    list.innerHTML = `
      <div class="patient-card">
        <h3>No exchange requests found</h3>
        <p>New secure access requests will appear here.</p>
      </div>
    `;
    return;
  }

  requests.forEach(function (request) {
    const status = request.status || "Pending";
    const statusClass =
      status === "Approved"
        ? "green"
        : status === "Rejected" || status === "Revoked"
        ? "yellow"
        : "blue";

    const card = document.createElement("div");
    card.className = "record-item";

    card.innerHTML = `
      <div class="record-avatar">${getInitials(request.patientName || "PT")}</div>

      <div>
        <h3>${request.patientName || "Unnamed Patient"}</h3>
        <p>
          MRN: ${request.mrn || "Not added"} •
          From: ${request.requestingFacilityName || "Unknown facility"} •
          Target: ${request.targetFacilityName || "Not found / unknown"}
        </p>

        <div class="patient-meta">
          <span>Access: ${request.accessLevel || "Read Only"}</span>
          <span>Status: ${status}</span>
          <span>Reason: ${request.reason || "Not added"}</span>
          <span>Requested: ${request.createdAt ? new Date(request.createdAt).toLocaleString() : "No date"}</span>
        </div>
      </div>

      <div class="record-actions">
        <span class="tag ${statusClass}">${status}</span>

        ${
          status === "Pending"
            ? `
              <button class="secondary-btn small-btn" onclick="approveExchangeRequest('${request._id}')">
                Approve
              </button>

              <button class="danger-btn small-btn" onclick="rejectExchangeRequest('${request._id}')">
                Reject
              </button>
            `
            : ""
        }

        ${
          status === "Approved"
            ? `
              <button class="primary-btn small-btn" onclick="quickLoadApprovedExchangeRecords('${request.mrn}')">
                View Records
              </button>
            `
            : ""
        }
      </div>
    `;

    list.appendChild(card);
  });
}

async function approveExchangeRequest(requestId) {
  const confirmApprove = confirm("Approve this secure exchange request?");

  if (!confirmApprove) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/exchange/requests/${requestId}/approve`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to approve request.");
      return;
    }

    alert(result.message || "Request approved successfully.");
    loadExchangeRequests();
  } catch (error) {
    console.error("Approve exchange request error:", error);
    alert("Backend connection failed while approving request.");
  }
}

async function rejectExchangeRequest(requestId) {
  const reason = prompt("Enter rejection reason:");

  if (reason === null) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/exchange/requests/${requestId}/reject`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        reason: reason || "Rejected by admin."
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Failed to reject request.");
      return;
    }

    alert(result.message || "Request rejected successfully.");
    loadExchangeRequests();
  } catch (error) {
    console.error("Reject exchange request error:", error);
    alert("Backend connection failed while rejecting request.");
  }
}

async function loadApprovedExchangeRecords(event) {
  if (event) event.preventDefault();

  const mrn = document.getElementById("approvedExchangeMrn")?.value.trim();

  if (!mrn) {
    alert("Please enter MRN.");
    return;
  }

  await fetchApprovedExchangeRecords(mrn);
}

function quickLoadApprovedExchangeRecords(mrn) {
  const input = document.getElementById("approvedExchangeMrn");

  if (input) {
    input.value = mrn;
  }

  fetchApprovedExchangeRecords(mrn);
}

async function fetchApprovedExchangeRecords(mrn) {
  const list = document.getElementById("approvedExchangeRecords");

  if (!list) return;

  const token = localStorage.getItem("db_token");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  list.innerHTML = `
    <div class="patient-card">
      <h3>Loading approved records...</h3>
      <p>Please wait.</p>
    </div>
  `;

  try {
    const response = await fetch(
      `${API_BASE_URL}/exchange/approved-records/${encodeURIComponent(mrn)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      list.innerHTML = `
        <div class="patient-card">
          <h3>Unable to load approved records</h3>
          <p>${result.message || "No approved exchange access found."}</p>
        </div>
      `;
      return;
    }

    renderApprovedExchangeRecords(result.data || []);
  } catch (error) {
    console.error("Approved exchange records error:", error);

    list.innerHTML = `
      <div class="patient-card">
        <h3>Backend connection failed</h3>
        <p>Make sure backend server is running.</p>
      </div>
    `;
  }
}

function renderApprovedExchangeRecords(records) {
  const list = document.getElementById("approvedExchangeRecords");

  if (!list) return;

  list.innerHTML = "";

  if (!records.length) {
    list.innerHTML = `
      <div class="patient-card">
        <h3>No approved treatment records found</h3>
        <p>This MRN has no approved exchange records available.</p>
      </div>
    `;
    return;
  }

  records.forEach(function (record) {
    const card = document.createElement("div");
    card.className = "record-item";

    card.innerHTML = `
      <div class="record-avatar">${getInitials(record.patientName || "TR")}</div>

      <div>
        <h3>${record.patientName || "Unnamed Patient"}</h3>
        <p>
          MRN: ${record.mrn || "Not added"} •
          Facility: ${record.facilityName || record.facility?.name || "Not added"}
        </p>

        <div class="patient-meta">
          <span>Status: ${record.status || "Draft"}</span>
          <span>Date: ${record.treatmentDate ? new Date(record.treatmentDate).toLocaleDateString() : "No date"}</span>
          <span>Outcome: ${record.postTreatmentResult?.treatmentOutcome || "Not added"}</span>
        </div>
      </div>

      <div class="record-actions">
        <button class="secondary-btn small-btn" onclick="openTreatmentDetail('${record._id}')">
          View Record
        </button>
      </div>
    `;

    list.appendChild(card);
  });
}
/* =========================
   ROLE-BASED FRONTEND ACTION HIDING
========================= */

function getCurrentUserRole() {
  try {
    const user = JSON.parse(localStorage.getItem("db_user") || "{}");
    return user.role || "";
  } catch (error) {
    return "";
  }
}

function applyActionPermissions() {
  const role = getCurrentUserRole();

  if (!role) return;

  const isSuperAdmin = role === "Super Admin";
  const isFacilityAdmin = role === "Facility Admin";
  const isDoctor = role === "Doctor";
  const isNurse = role === "Nurse";
  const isTechnician = role === "Dialysis Technician";
  const isViewer = role === "Viewer";

  /*
    Viewer:
    Can only view allowed records.
  */
  if (isViewer) {
    hideElementsByText([
      "+ Add Patient",
      "+ New Patient",
      "+ New Treatment",
      "Save Patient",
      "Update Patient",
      "Save Draft",
      "Sign & Lock",
      "Clear Draft",
      "Delete",
      "Upload File",
      "Submit Access Request",
      "Add Access",
      "Activate Plan",
      "Approve",
      "Reject"
    ]);

    hideSelectors([
      "#addPatientPanel",
      "#editPatientPanel",
      "form[onsubmit='addPatient(event)']",
      "form[onsubmit='updatePatient(event)']",
      "form[onsubmit='createExchangeRequest(event)']"
    ]);
  }

  /*
    Dialysis Technician:
    Can document treatment, but should not sign final record or manage admin actions.
  */
  if (isTechnician) {
    hideElementsByText([
      "Sign & Lock",
      "Delete",
      "Approve",
      "Reject",
      "Activate Plan",
      "Add Access"
    ]);

    hideSelectors([
      "#addPatientPanel",
      "#editPatientPanel"
    ]);
  }

  /*
    Doctor/Nurse:
    Can manage clinical records but not platform/admin actions.
  */
  if (isDoctor || isNurse) {
    hideElementsByText([
      "Delete",
      "Approve",
      "Reject",
      "Activate Plan",
      "Add Access"
    ]);
  }

  /*
    Facility Admin:
    Can manage facility data but not platform plan activation unless we allow it later.
  */
  if (isFacilityAdmin) {
    hideElementsByText([
      "Activate Plan"
    ]);
  }

  /*
    Super Admin:
    Full UI access.
  */
  if (isSuperAdmin) {
    return;
  }
}

function hideElementsByText(textList) {
  const buttons = document.querySelectorAll("button, a");

  buttons.forEach(function (element) {
    const text = element.textContent.trim();

    textList.forEach(function (targetText) {
      if (text.includes(targetText)) {
        element.style.display = "none";
      }
    });
  });
}

function hideSelectors(selectors) {
  selectors.forEach(function (selector) {
    document.querySelectorAll(selector).forEach(function (element) {
      element.style.display = "none";
    });
  });
}
document.addEventListener("DOMContentLoaded", function () {
  setTimeout(function () {
    applyActionPermissions();
  }, 500);
});

/* =========================
   SMALL GLOBAL HELPERS
========================= */

function getInitials(name) {
  if (!name) {
    return "NA";
  }

  return String(name)
    .trim()
    .split(" ")
    .filter(Boolean)
    .map(function (word) {
      return word[0];
    })
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
/* =========================
   PRINT ALL TREATMENTS
========================= */

async function printAllTreatments() {
  const token = getAuthToken();

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  const searchValue = document.getElementById("recordSearch")?.value.trim() || "";

  try {
    const response = await fetch(
      `${API_BASE_URL}/treatments?search=${encodeURIComponent(searchValue)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      alert(result.message || "Unable to load treatment records for printing.");
      return;
    }

    const records = result.data || [];

    if (!records.length) {
      alert("No treatment records available to print.");
      return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Popup blocked. Please allow popups to print all treatments.");
      return;
    }

    const rowsHtml = records
      .map(function (record, index) {
        const facility =
          record.facilityName ||
          record.facility?.name ||
          "Not added";

        const orders = record.doctorOrders || {};
        const pre = record.preTreatmentAssessment || {};
        const post = record.postTreatmentResult || {};
        const sign = record.signOff || {};

        const date = record.treatmentDate
          ? new Date(record.treatmentDate).toLocaleString()
          : "Not added";

        const signedAt = sign.signedAt
          ? new Date(sign.signedAt).toLocaleString()
          : "Not signed";

        return `
          <section class="print-record">
            <div class="print-record-head">
              <h2>${index + 1}. ${record.patientName || "Unnamed Patient"}</h2>
              <span>${record.status || "Draft"}</span>
            </div>

            <div class="print-grid">
              <p><strong>MRN:</strong> ${record.mrn || "Not added"}</p>
              <p><strong>Facility:</strong> ${facility}</p>
              <p><strong>Treatment Date:</strong> ${date}</p>
              <p><strong>Treating Staff:</strong> ${record.treatingStaff || "Not added"}</p>
            </div>

            <h3>MD Order / Prescription</h3>
            <div class="print-grid">
              <p><strong>Duration:</strong> ${orders.duration || "Not added"}</p>
              <p><strong>Dialyzer:</strong> ${orders.dialyzer || "Not added"}</p>
              <p><strong>BFR:</strong> ${orders.bfrOrder || "Not added"}</p>
              <p><strong>DFR:</strong> ${orders.dfrOrder || "Not added"}</p>
              <p><strong>UF Goal:</strong> ${orders.ufGoal || "Not added"}</p>
              <p><strong>Heparin:</strong> ${orders.heparin || "Not added"}</p>
            </div>
            <p><strong>Doctor Instructions:</strong> ${orders.doctorInstructions || "Not added"}</p>

            <h3>Pre-Treatment</h3>
            <div class="print-grid">
              <p><strong>Pre Weight:</strong> ${pre.preWeight || "Not added"}</p>
              <p><strong>Pre BP:</strong> ${pre.preBP || "Not added"}</p>
              <p><strong>Pulse:</strong> ${pre.prePulse || "Not added"}</p>
              <p><strong>Access Condition:</strong> ${pre.accessCondition || "Not added"}</p>
            </div>

            <h3>Post-Treatment</h3>
            <div class="print-grid">
              <p><strong>Post Weight:</strong> ${post.postWeight || "Not added"}</p>
              <p><strong>Post BP:</strong> ${post.postBP || "Not added"}</p>
              <p><strong>Outcome:</strong> ${post.treatmentOutcome || "Not added"}</p>
              <p><strong>Doctor Review:</strong> ${post.doctorReview || "Not added"}</p>
            </div>

            <p><strong>Patient Response:</strong> ${post.patientResponse || "Not added"}</p>
            <p><strong>Complications:</strong> ${post.complications || "Not added"}</p>
            <p><strong>Recommendations:</strong> ${post.recommendations || "Not added"}</p>

            <h3>Final Sign-off</h3>
            <div class="print-grid">
              <p><strong>Initials:</strong> ${sign.initials || "Not added"}</p>
              <p><strong>Signature:</strong> ${sign.signatureName || "Not added"}</p>
              <p><strong>Signed At:</strong> ${signedAt}</p>
              <p><strong>Locked:</strong> ${record.isLocked ? "Yes" : "No"}</p>
            </div>
            <p><strong>Final Notes:</strong> ${sign.finalNotes || "Not added"}</p>
          </section>
        `;
      })
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>All Treatment Records | Dialysis Bedside</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            color: #111827;
            margin: 28px;
            background: #ffffff;
          }

          .print-header {
            border-bottom: 3px solid #111827;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }

          .print-header h1 {
            margin: 0;
            font-size: 28px;
          }

          .print-header p {
            margin: 8px 0 0;
            color: #4b5563;
          }

          .print-record {
            page-break-after: always;
            border: 1px solid #d1d5db;
            border-radius: 14px;
            padding: 20px;
            margin-bottom: 24px;
          }

          .print-record-head {
            display: flex;
            justify-content: space-between;
            gap: 16px;
            border-bottom: 1px solid #e5e7eb;
            padding-bottom: 12px;
            margin-bottom: 16px;
          }

          .print-record-head h2 {
            margin: 0;
            font-size: 22px;
          }

          .print-record-head span {
            font-weight: bold;
            background: #f3f4f6;
            border: 1px solid #d1d5db;
            padding: 8px 12px;
            border-radius: 999px;
            height: fit-content;
          }

          h3 {
            margin-top: 18px;
            margin-bottom: 8px;
            font-size: 16px;
            border-bottom: 1px solid #e5e7eb;
            padding-bottom: 6px;
          }

          p {
            line-height: 1.5;
            margin: 6px 0;
          }

          .print-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 8px 18px;
          }

          @media print {
            body {
              margin: 18px;
            }

            .print-record {
              page-break-after: always;
            }
          }
        </style>
      </head>

      <body>
        <div class="print-header">
      <h1>Dialysis Bedside — ${getPrintReportTitle()}</h1>
          <p>Total Records: ${records.length}</p>
          <p>Generated: ${new Date().toLocaleString()}</p>
        </div>

        ${rowsHtml}

        <script>
          window.onload = function () {
            window.print();
          };
        <\/script>
      </body>
      </html>
    `);

    printWindow.document.close();
  } catch (error) {
    console.error("Print all treatments error:", error);
    alert("Failed to prepare all treatment records for printing.");
  }
}
/* =========================
   PLAN-BASED UI MESSAGING
========================= */

function getCurrentUserPlan() {
  try {
    const user = JSON.parse(localStorage.getItem("db_user") || "{}");

    return (
      user.plan ||
      user.facilityPlan ||
      user.facility?.plan ||
      "Free Trial"
    );
  } catch (error) {
    return "Free Trial";
  }
}

function applyPlanBasedMessaging() {
  const plan = getCurrentUserPlan();

  const recordsTitle = document.getElementById("recordsAccessTitle");
  const recordsSubtitle = document.getElementById("recordsAccessSubtitle");

  if (recordsTitle && recordsSubtitle) {
    if (plan === "Individual User") {
      recordsTitle.textContent = "My Documented Treatments";
      recordsSubtitle.textContent =
        "You are viewing treatment records documented by your own account. You can print one treatment or all of your documented treatments.";
    } else if (plan === "Facility Administration") {
      recordsTitle.textContent = "Facility Treatment Records";
      recordsSubtitle.textContent =
        "You are viewing treatment documentation available under your facility administration plan.";
    } else if (plan === "Facility IP Infrastructure") {
      recordsTitle.textContent = "Facility / IP Infrastructure Records";
      recordsSubtitle.textContent =
        "You are viewing records under the facility IP infrastructure access plan.";
    } else {
      recordsTitle.textContent = "Clinical Treatment History";
      recordsSubtitle.textContent =
        "Search by patient name, MRN, facility, status, prescription, or outcome.";
    }
  }
}

document.addEventListener("DOMContentLoaded", function () {
  setTimeout(function () {
    applyPlanBasedMessaging();
  }, 300);
});

function applyDashboardPlanMessage() {
  const box = document.getElementById("planAccessMessage");

  if (!box) return;

  const plan = getCurrentUserPlan();

  if (plan === "Individual User") {
    box.textContent =
      "Individual User Plan: You can document dialysis treatments and print one or all treatments created by your own account.";
  } else if (plan === "Facility Administration") {
    box.textContent =
      "Facility Administration Plan: Your facility can manage multiple patient documentation, staff access, treatment records, and printing.";
  } else if (plan === "Facility IP Infrastructure") {
    box.textContent =
      "Facility IP Infrastructure Plan: This account is prepared for broader hospital/facility network access and infrastructure-level usage.";
  } else {
    box.textContent =
      "Free Trial: Your account is currently using trial access until a plan is activated.";
  }
}

document.addEventListener("DOMContentLoaded", function () {
  setTimeout(function () {
    applyDashboardPlanMessage();
  }, 500);
});
/* =========================
   PLAN-BASED PRINT BUTTON TEXT
========================= */

function applyPrintButtonText() {
  const button = document.getElementById("printAllTreatmentsBtn");

  if (!button) return;

  const plan = getCurrentUserPlan();

  if (plan === "Individual User") {
    button.textContent = "Print My Treatments";
  } else if (plan === "Facility Administration") {
    button.textContent = "Print Facility Records";
  } else if (plan === "Facility IP Infrastructure") {
    button.textContent = "Print Facility/IP Records";
  } else {
    button.textContent = "Print All";
  }
}

document.addEventListener("DOMContentLoaded", function () {
  setTimeout(function () {
    applyPrintButtonText();
  }, 400);
});
function getPrintReportTitle() {
  const plan = getCurrentUserPlan();

  if (plan === "Individual User") {
    return "My Documented Treatments";
  }

  if (plan === "Facility Administration") {
    return "Facility Treatment Records";
  }

  if (plan === "Facility IP Infrastructure") {
    return "Facility / IP Treatment Records";
  }

  return "Treatment Records";
}