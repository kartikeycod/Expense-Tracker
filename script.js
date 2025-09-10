import { initializeApp } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js";
import { 
  getFirestore, collection, addDoc, onSnapshot, query, orderBy,
  deleteDoc, doc, updateDoc 
} from "https://www.gstatic.com/firebasejs/12.2.1/firebase-firestore.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAPhs0gqiRlMwHKxJhUlU4sLhAv55850-Y",
  authDomain: "expensetracker-58f72.firebaseapp.com",
  projectId: "expensetracker-58f72",
  storageBucket: "expensetracker-58f72.firebasestorage.app",
  messagingSenderId: "43657758640",
  appId: "1:43657758640:web:36adab87e0431530f17875"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Current date
document.getElementById("currentDate").textContent = "Today: " + new Date().toDateString();

// Section switching
window.showSection = (id) => {
  document.querySelectorAll("section").forEach(sec => sec.classList.remove("active"));
  document.getElementById(id).classList.add("active");
};

// Add expense
document.getElementById("expenseForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const amount = Number(document.getElementById("amount").value);
  const purpose = document.getElementById("purpose").value;
  const payee = document.getElementById("payee").value;

  try {
    await addDoc(collection(db, "expenses"), {
      amount, purpose, payee: payee||null,
      date: new Date().toISOString().split("T")[0],
      time: new Date().toLocaleTimeString(),
      createdAt: new Date().toISOString()
    });
    document.getElementById("statusMsg").textContent = "Expense added!";
    e.target.reset();
    setTimeout(()=>document.getElementById("statusMsg").textContent="",2000);
  } catch(err){console.error(err);}
});

// Filter select behavior
const filterSelect = document.getElementById("filterSelect");
const customMonth = document.getElementById("customMonth");
const customYear = document.getElementById("customYear");
filterSelect.addEventListener("change", ()=>{
  if(filterSelect.value=="custom"){
    customMonth.style.display="inline-block";
    customYear.style.display="inline-block";
  }else{
    customMonth.style.display="none";
    customYear.style.display="none";
  }
});
document.getElementById("applyFilterBtn").onclick = () => renderHistory(snapshotGlobal);

// Live dashboard + history
const historyContainer = document.getElementById("historyContainer");
let snapshotGlobal = null;

const q = query(collection(db, "expenses"), orderBy("createdAt", "desc"));
onSnapshot(q, (snapshot)=>{
  snapshotGlobal = snapshot;
  let daily=0, monthly=0, yearly=0;
  const today = new Date().toISOString().split("T")[0];
  const month = today.slice(0,7);
  const year = today.slice(0,4);

  snapshot.forEach(docSnap => {
    const exp = docSnap.data();
    if(exp.date===today) daily+=exp.amount;
    if(exp.date.startsWith(month)) monthly+=exp.amount;
    if(exp.date.startsWith(year)) yearly+=exp.amount;
  });

  document.getElementById("dailyTotal").textContent=daily;
  document.getElementById("monthlyTotal").textContent=monthly;
  document.getElementById("yearlyTotal").textContent=yearly;

  renderHistory(snapshot);
});

// Render history function
function renderHistory(snapshot){
  historyContainer.innerHTML="";
  let filtered=[];
  const f = filterSelect.value;
  const customM = customMonth.value;
  const customY = customYear.value;
  snapshot.forEach(docSnap=>{
    const exp = docSnap.data();
    const id = docSnap.id;
    if(f=="thisMonth" && !exp.date.startsWith(new Date().toISOString().slice(0,7))) return;
    if(f=="thisYear" && !exp.date.startsWith(new Date().toISOString().slice(0,4))) return;
    if(f=="custom"){
      if(customM && !exp.date.startsWith(customM)) return;
      if(customY && !exp.date.startsWith(customY)) return;
    }
    filtered.push({id,...exp});
  });

  // Group by month-year
  const groups = {};
  filtered.forEach(exp=>{
    const ym = exp.date.slice(0,7);
    if(!groups[ym]) groups[ym]=[];
    groups[ym].push(exp);
  });

  Object.keys(groups).sort().reverse().forEach(ym=>{
    const group=document.createElement("div"); group.classList.add("history-group");
    const [y,m]=ym.split("-");
    const heading=document.createElement("h3"); heading.textContent=`${y}-${m}`;
    const table=document.createElement("table"); table.classList.add("history-table");
    table.innerHTML=`<thead><tr>
      <th>Amount</th><th>Purpose</th><th>Payee</th><th>Date</th><th>Time</th><th>Actions</th>
      </tr></thead>`;
    const tbody=document.createElement("tbody");
    groups[ym].forEach(exp=>{
      const tr=document.createElement("tr");
      tr.innerHTML=`<td>${exp.amount}</td>
        <td>${exp.purpose}</td>
        <td>${exp.payee||"-"}</td>
        <td>${exp.date}</td>
        <td>${exp.time}</td>
        <td>
        <button onclick="editExpense('${exp.id}',${exp.amount},'${exp.purpose}','${exp.payee||''}')">✏️</button>
        <button onclick="deleteExpense('${exp.id}')">🗑️</button>
        </td>`;
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    heading.onclick=()=>table.classList.toggle("hidden");
    group.appendChild(heading);
    group.appendChild(table);
    historyContainer.appendChild(group);
  });
}

// Delete & Edit
window.deleteExpense=async (id)=>{if(confirm("Delete?")) await deleteDoc(doc(db,"expenses",id));};
window.editExpense=async (id,oldAmount,oldPurpose,oldPayee)=>{
  const newAmount=prompt("Amount:",oldAmount);
  const newPurpose=prompt("Purpose:",oldPurpose);
  const newPayee=prompt("Payee:",oldPayee||"");
  if(newAmount && newPurpose) await updateDoc(doc(db,"expenses",id),{amount:Number(newAmount),purpose:newPurpose,payee:newPayee||null});
};
