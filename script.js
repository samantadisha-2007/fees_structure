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

async function downloadReceipt(id){

let student =
students.find(student =>
student.id === id
);

const { jsPDF } = window.jspdf;

const doc = new jsPDF();

doc.setFontSize(20);

doc.text(
"Student Fee Receipt",
60,
20
);

doc.setFontSize(12);

doc.text(
"Name: " + student.name,
20,
50
);

doc.text(
"Class: " + student.className,
20,
65
);

doc.text(
"Month: " + student.month,
20,
80
);

doc.text(
"Total Fees: Rs. " +
student.totalFees,
20,
95
);

doc.text(
"Paid Fees: Rs. " +
student.paidFees,
20,
110
);

doc.text(
"Due Fees: Rs. " +
(student.totalFees -
student.paidFees),
20,
125
);

doc.save(
student.name + "_receipt.pdf"
);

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