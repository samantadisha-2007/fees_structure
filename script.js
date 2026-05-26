import { initializeApp } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

// debug alert removed


// ================= FIREBASE CONFIG =================

const firebaseConfig = {

apiKey: "AIzaSyC7qwI6P5m53rJ3p8bSB_Fei6nldNlgbWQ",

authDomain: "fees-structure-8b8c2.firebaseapp.com",

projectId: "fees-structure-8b8c2",

storageBucket: "fees-structure-8b8c2.firebasestorage.app",

messagingSenderId: "320624528304",

appId: "1:320624528304:web:23c753f90c96d486366475",

measurementId: "G-8ES386K5QN"

};


// ================= INITIALIZE =================

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

const studentsCollection = collection(db, "students");

let students = [];

let filter = "all";

let editId = null;

// ================= LOAD FIREBASE DATA =================

async function loadStudents(){
  try {
    students = [];

    const querySnapshot = await getDocs(studentsCollection);

    querySnapshot.forEach((docItem)=>{
      students.push({
        firebaseId: docItem.id,
        id: docItem.id,
        ...docItem.data()
      });
    });

    renderStudents();
  } catch (error) {
    console.error("Failed to load students:", error);
    alert("Unable to load student data. Check console for details.");
  }
}


// ================= ADD / UPDATE STUDENT =================

async function addStudent(){
console.log("Button clicked");

let name = document.getElementById("name").value.trim();

let className = document.getElementById("class").value;

let totalFees = Number(document.getElementById("fees").value);

let paidFees = Number(document.getElementById("paid").value || 0);

let month = document.getElementById("month").value;

let photoInput = document.getElementById("photo");


if(name === "" || className === "" || month === "" || isNaN(totalFees) || totalFees <= 0){
  alert("Please fill all fields and enter a valid Total Fees amount");
  return;
}


let reader = new FileReader();

reader.onload = async function(e){
  try {
    let photo = e.target.result || "";

    // ================= UPDATE =================

    if(editId){
      let student = students.find(s => s.id === editId);

      if(!student){
        alert("Student not found.");
        return;
      }

      await updateDoc(
        doc(db, "students", student.firebaseId),
        {
          name,
          className,
          totalFees,
          paidFees,
          month,
          photo
        }
      );

      alert("Student Updated ✅");

      editId = null;

      await loadStudents();

      clearForm();

      return;
    }

    // ================= ADD =================

    let studentData = {
      name,
      className,
      totalFees,
      paidFees,
      month,
      photo,
      history:[
        {
          date: new Date().toLocaleString(),
          amount: paidFees
        }
      ]
    };

    const docRef = await addDoc(studentsCollection, studentData);

    students.push({
      ...studentData,
      firebaseId: docRef.id,
      id: docRef.id
    });

    clearForm();
    renderStudents();
    alert("Student Added Successfully ✅");
  } catch (error) {
    console.error("Failed to save student:", error);
    alert("Unable to save student. Check console for details.");
  }
};


// ================= PHOTO =================

if(photoInput.files[0]){
    reader.readAsDataURL(photoInput.files[0]);
}else{
    let fakeEvent = {
        target: {
            result: ""
        }
    };
    reader.onload(fakeEvent);
}

}


// ================= CLEAR FORM =================

function clearForm(){

document.getElementById("name").value="";

document.getElementById("class").value="";

document.getElementById("fees").value="";

document.getElementById("paid").value="";

document.getElementById("month").value="";

document.getElementById("photo").value="";

}


// ================= EDIT STUDENT =================

function editStudent(id){

let student = students.find(student => student.id === id);

if(!student){
  alert("Student not found.");
  return;
}

document.getElementById("name").value = student.name;

document.getElementById("class").value =
student.className;

document.getElementById("fees").value =
student.totalFees;

document.getElementById("paid").value =
student.paidFees;

document.getElementById("month").value =
student.month;

editId = id;

}


// ================= RENDER STUDENTS =================

function renderStudents(){

let tableBody =
document.getElementById("tableBody");

tableBody.innerHTML = "";

let search = document
.getElementById("search")
.value
.toLowerCase();

let selectedClass =
document.getElementById("classFilter").value;


let filtered = students.filter(student=>{

let due =
student.totalFees - student.paidFees;

let matchSearch =
student.name.toLowerCase().includes(search);

let matchClass =
selectedClass === "all" ||
student.className === selectedClass;


if(filter==="paid"){

return matchSearch &&
matchClass &&
due===0;

}


if(filter==="due"){

return matchSearch &&
matchClass &&
due>0;

}


return matchSearch && matchClass;

});


filtered.forEach(student=>{

let due =
student.totalFees - student.paidFees;

tableBody.innerHTML += `

<tr>

<td>

<img
src="${
student.photo ||
'https://via.placeholder.com/50'
}"
class="student-photo"
>

</td>

<td>

${student.name}

${due > 10000
? '<div class="warning">⚠ High Due</div>'
: ''}

</td>

<td>${student.className}</td>

<td>
Rs. ${Number(student.totalFees)
.toLocaleString("en-IN")}
</td>

<td>
Rs. ${Number(student.paidFees)
.toLocaleString("en-IN")}
</td>

<td class="red">
Rs. ${Number(due)
.toLocaleString("en-IN")}
</td>

<td>

${
due===0
?
'<span class="status-paid">Paid</span>'
:
'<span class="status-due">Due</span>'
}

</td>

<td>

<button
class="action-btn pay-btn"
onclick="payFees('${student.id}')"
>
Pay
</button>

<button
class="action-btn edit-btn"
onclick="editStudent('${student.id}')"
>
Edit
</button>

<button
class="action-btn delete-btn"
onclick="deleteStudent('${student.id}')"
>
Delete
</button>

<button
class="action-btn receipt-btn"
onclick="downloadReceipt('${student.id}')"
>
PDF
</button>

</td>

</tr>

`;

});

updateDashboard();

}


// ================= PAY FEES =================

function payFees(id){

let amount = Number(
prompt("Enter payment amount")
);

if(!amount || amount<=0){
return;
}

students = students.map(student=>{

if(student.id===id){

student.paidFees += amount;

if(student.paidFees > student.totalFees){

student.paidFees = student.totalFees;

}

student.history = student.history || [];

student.history.push({
  date: new Date().toLocaleString(),
  amount
});

showHistory(student.history);

}

return student;

});

renderStudents();

}


// ================= HISTORY =================

function showHistory(history){

let historyBox =
document.getElementById("paymentHistory");

historyBox.innerHTML =
"<h3>Payment History</h3>";

history.forEach(item=>{

historyBox.innerHTML += `

<div class="history-item">

<p>
<b>Date:</b>
${item.date}
</p>

<p>
<b>Amount:</b>
Rs. ${Number(item.amount)
.toLocaleString("en-IN")}
</p>

</div>

`;

});

}


// ================= DELETE =================

async function deleteStudent(id){

let confirmDelete =
confirm("Delete this student?");

if(confirmDelete){

let student =
students.find(
s => s.id === id
);


await deleteDoc(
  doc(db, "students", student.firebaseId)
);


students = students.filter(

student => student.id !== id

);


renderStudents();

alert("Student Deleted ✅");

}

}


// ================= FILTER =================

function setFilter(type){

filter = type;

renderStudents();

}


// ================= DASHBOARD =================

function updateDashboard(){

document.getElementById(
"totalStudents"
).innerText = students.length;

let collectionAmount = 0;

let due = 0;

let highDue = 0;


students.forEach(student=>{

collectionAmount +=
student.paidFees;

let studentDue =
student.totalFees -
student.paidFees;

due += studentDue;

if(studentDue > 10000){

highDue++;

}

});


document.getElementById(
"totalCollection"
).innerText =
"Rs. " +
collectionAmount.toLocaleString("en-IN");


document.getElementById(
"totalDue"
).innerText =
"Rs. " +
due.toLocaleString("en-IN");


document.getElementById(
"highDue"
).innerText = highDue;

}


// ================= PDF RECEIPT =================

async function downloadReceipt(id) {

  let student = students.find(
    student => student.id === id
  );

  if (!student) {
    alert("Student not found.");
    return;
  }

  console.log('downloadReceipt: building PDF for', student.name);

  if (!window.jspdf || !window.jspdf.jsPDF) {
    alert("PDF library not loaded. Reload the page and try again.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const logo = new Image();
  logo.src = "images/logo.png";

  function build(includeLogo) {

    /* optional page background */
    doc.setFillColor(255,255,255);
    doc.rect(0,0,210,297,"F");

    /* header area background */
    doc.setFillColor(16,42,87);
    doc.roundedRect(12,12,186,34,4,4,"F");

    /* logo (left) */
    if (includeLogo && logo.complete && logo.naturalWidth !== 0) {
      try { doc.addImage(logo, "PNG", 18, 16, 22, 22); } catch(e) {}
    }

    /* school name (center) */
    doc.setFont("helvetica","bold");
    doc.setFontSize(14);
    doc.setTextColor(255,255,255);
    doc.text("MANGALDARI VIDYASAGAR SISHU NIKETAN", 105, 26, { align: "center" });

    /* address (center) */
    doc.setFont("helvetica","normal");
    doc.setFontSize(9);
    doc.setTextColor(220,230,245);
    doc.text("Mangaldari, Ratulia, Panskura, Purba Medinipur, West Bengal - 721139", 105, 34, { align: "center" });

    /* divider */
    doc.setDrawColor(90,120,180);
    doc.setLineWidth(0.6);
    doc.line(15, 50, 195, 50);

    /* title */
    doc.setFont("helvetica","bold");
    doc.setFontSize(16);
    doc.setTextColor(0,51,102);
    doc.text("FEE PAYMENT RECEIPT", 105, 60, { align: "center" });

    /* date & receipt */
    doc.setFontSize(11);
    doc.text("Date: " + new Date().toLocaleDateString(), 20, 95);
    

    /* details box */
    /* details box background */
doc.setFillColor(248, 250, 255);
doc.roundedRect(20, 102, 170, 100, 4, 4, "F");

/* border */
doc.setDrawColor(180, 190, 210);
doc.setLineWidth(0.6);
doc.roundedRect(20, 102, 170, 100, 4, 4);
/* section heading */
doc.setFont("helvetica", "bold");
doc.setFontSize(13);
doc.setTextColor(0, 51, 102);
doc.text("Student Fee Details", 28, 114);

/* divider */
doc.setDrawColor(210);
doc.line(28, 118, 182, 118);

/* details text */
doc.setFillColor(248, 250, 255);
doc.roundedRect(20, 102, 170, 100, 4, 4, "F");

doc.setDrawColor(180, 190, 210);
doc.roundedRect(20, 102, 170, 100, 4, 4);
/* heading */
doc.setFont("helvetica", "bold");
doc.setFontSize(13);
doc.setTextColor(0, 51, 102);
doc.text("Student Fee Details", 28, 114);
/* divider */
doc.line(28, 118, 182, 118);

/* labels + values */
doc.setFontSize(12);
doc.setTextColor(0, 0, 0);

doc.setFont("helvetica", "bold");
doc.text("Student Name :", 28, 132);
doc.text("Class :", 28, 146);
doc.text("Month :", 28, 160);
doc.text("Total Fees :", 28, 174);
doc.text("Paid Fees :", 28, 188);
doc.text("Due Fees :", 28, 198);

doc.setFont("helvetica", "normal");

doc.text(String(student.name || ""), 75, 132);
doc.text(String(student.className || ""), 75, 146);
doc.text(String(student.month || ""), 75, 160);
doc.text("Rs. " + String(student.totalFees || 0), 75, 174);
//paid fees
doc.setFont("helvetica", "bold");
doc.setTextColor(0,128,0);
doc.text("Paid Fees :", 28, 188);

doc.setFont("helvetica", "normal");
doc.text("Rs. " + student.paidFees, 75, 188);
//due fees
doc.setFont("helvetica", "bold");
doc.setTextColor(220,53,69);
doc.text("Due Fees :", 28, 198);
doc.setFont("helvetica", "normal");
doc.text(
  "Rs. " + (student.totalFees - student.paidFees),
  75,
  198
);

    /* signature */
    doc.line(140,230,185,230);
    doc.setFontSize(11);
    doc.text("Authorized Signature", 145, 238);

    /* footer */
    

    doc.save(student.name + "_receipt.pdf");
  }

  logo.onload = function(){ build(true); };
  logo.onerror = function(){ build(false); };
  if (logo.complete) {
    if (logo.naturalWidth !== 0) build(true);
    else build(false);
  }

}
  

// ================= EXCEL =================

function downloadExcel(){

let selectedMonth = prompt(
"Enter Month Name"
);

if(!selectedMonth){
return;
}

let monthlyStudents =
students.filter(student =>

student.month.toLowerCase()
=== selectedMonth.toLowerCase()

);


if(monthlyStudents.length === 0){

alert("No records found");

return;

}


let excelData =
monthlyStudents.map(student => {

return {

"Student Name":
student.name,

"Class":
student.className,

"Month":
student.month,

"Total Fees":
student.totalFees,

"Paid Fees":
student.paidFees,

"Due Fees":
student.totalFees -
student.paidFees

};

});


let workbook =
XLSX.utils.book_new();

let worksheet =
XLSX.utils.json_to_sheet(excelData);

XLSX.utils.book_append_sheet(
workbook,
worksheet,
selectedMonth
);

XLSX.writeFile(
workbook,
selectedMonth + "_Fee_Report.xlsx"
);

}


// ================= MONTH DATA =================

function showMonthData(){

let selectedMonth =
document.getElementById(
"monthDataFilter"
).value;

let resultBox =
document.getElementById(
"monthDataResult"
);

if(selectedMonth===""){

resultBox.innerHTML = "";

return;

}


let monthStudents =
students.filter(student =>

student.month === selectedMonth

);


if(monthStudents.length===0){

resultBox.innerHTML =
"<p>No records found.</p>";

return;

}


let totalCollection = 0;

let totalDue = 0;

let totalStudents =
monthStudents.length;


monthStudents.forEach(student=>{

let due =
student.totalFees -
student.paidFees;

totalCollection +=
student.paidFees;

totalDue += due;

});


resultBox.innerHTML = `

<div class="month-summary">

<h3>${selectedMonth} Report</h3>

<p>
<b>Total Students:</b>
${totalStudents}
</p>

<p>
<b>Total Collection:</b>
Rs. ${totalCollection.toLocaleString("en-IN")}
</p>

<p>
<b>Total Due:</b>
Rs. ${totalDue.toLocaleString("en-IN")}
</p>

</div>

`;

}


// ================= INITIAL LOAD =================

loadStudents();

window.addStudent = addStudent;

window.renderStudents = renderStudents;

window.deleteStudent = deleteStudent;

window.editStudent = editStudent;

window.payFees = payFees;

window.downloadReceipt = downloadReceipt;

window.downloadExcel = downloadExcel;

window.showMonthData = showMonthData;

window.setFilter = setFilter;