export interface Employee {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  joiningDate: string;
  department: string;
  manager: string;
  role: string;
  employmentType: string;
  status: "active" | "inactive";
  avatar?: string;
  salary: number;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: "casual" | "sick" | "paid" | "wfh";
  startDate: string;
  endDate: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  appliedDate: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  month: string;
  basicSalary: number;
  allowances: number;
  bonus: number;
  deductions: number;
  netSalary: number;
  paymentDate: string;
  status: "paid" | "pending";
}

export interface Asset {
  id: string;
  assetId: string;
  name: string;
  type: "laptop" | "mobile" | "monitor" | "vehicle" | "equipment";
  serialNumber: string;
  purchaseDate: string;
  status: "assigned" | "available" | "maintenance" | "retired";
  condition: "excellent" | "good" | "fair" | "poor";
  assignedTo?: string;
  assignedEmployeeName?: string;
}

export interface Project {
  id: string;
  projectId: string;
  name: string;
  client: string;
  startDate: string;
  endDate: string;
  status: "active" | "completed" | "on_hold" | "cancelled";
  progress: number;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  assignedTo: string;
  assignedEmployeeName: string;
  dueDate: string;
  status: "todo" | "in_progress" | "review" | "done";
}

export interface Document {
  id: string;
  name: string;
  type: "offer_letter" | "id_proof" | "certificate" | "contract" | "resume";
  employeeId: string;
  employeeName: string;
  uploadDate: string;
  size: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: "leave" | "task" | "payroll" | "document";
  read: boolean;
  date: string;
}

export const employees: Employee[] = [
  {
    id: "1",
    employeeId: "EMP001",
    name: "James Wilson",
    email: "james@hrflow.com",
    phone: "+1 555-0101",
    address: "123 Main St, NY",
    dateOfBirth: "1990-05-15",
    joiningDate: "2022-01-10",
    department: "Engineering",
    manager: "Emily Davis",
    role: "Software Engineer",
    employmentType: "Full-time",
    status: "active",
    salary: 85000,
  },
  {
    id: "2",
    employeeId: "EMP002",
    name: "Sophia Martinez",
    email: "sophia@hrflow.com",
    phone: "+1 555-0102",
    address: "456 Oak Ave, CA",
    dateOfBirth: "1988-08-22",
    joiningDate: "2021-06-15",
    department: "Design",
    manager: "Emily Davis",
    role: "UI/UX Designer",
    employmentType: "Full-time",
    status: "active",
    salary: 78000,
  },
  {
    id: "3",
    employeeId: "EMP003",
    name: "Liam Brown",
    email: "liam@hrflow.com",
    phone: "+1 555-0103",
    address: "789 Pine Rd, TX",
    dateOfBirth: "1992-03-10",
    joiningDate: "2023-02-01",
    department: "Engineering",
    manager: "Emily Davis",
    role: "Backend Developer",
    employmentType: "Full-time",
    status: "active",
    salary: 92000,
  },
  {
    id: "4",
    employeeId: "EMP004",
    name: "Olivia Taylor",
    email: "olivia@hrflow.com",
    phone: "+1 555-0104",
    address: "321 Elm St, WA",
    dateOfBirth: "1991-11-28",
    joiningDate: "2022-09-20",
    department: "Marketing",
    manager: "Emily Davis",
    role: "Marketing Manager",
    employmentType: "Full-time",
    status: "active",
    salary: 75000,
  },
  {
    id: "5",
    employeeId: "EMP005",
    name: "Noah Anderson",
    email: "noah@hrflow.com",
    phone: "+1 555-0105",
    address: "654 Maple Dr, IL",
    dateOfBirth: "1995-07-04",
    joiningDate: "2023-08-12",
    department: "Engineering",
    manager: "Emily Davis",
    role: "Frontend Developer",
    employmentType: "Contract",
    status: "active",
    salary: 70000,
  },
  {
    id: "6",
    employeeId: "EMP006",
    name: "Ava Thomas",
    email: "ava@hrflow.com",
    phone: "+1 555-0106",
    address: "987 Cedar Ln, FL",
    dateOfBirth: "1993-01-17",
    joiningDate: "2021-11-01",
    department: "HR",
    manager: "Michael Chen",
    role: "HR Coordinator",
    employmentType: "Full-time",
    status: "active",
    salary: 62000,
  },
  {
    id: "7",
    employeeId: "EMP007",
    name: "Ethan Garcia",
    email: "ethan@hrflow.com",
    phone: "+1 555-0107",
    address: "147 Birch Way, CO",
    dateOfBirth: "1989-09-30",
    joiningDate: "2020-04-15",
    department: "Finance",
    manager: "Emily Davis",
    role: "Financial Analyst",
    employmentType: "Full-time",
    status: "active",
    salary: 80000,
  },
  {
    id: "8",
    employeeId: "EMP008",
    name: "Isabella Lee",
    email: "isabella@hrflow.com",
    phone: "+1 555-0108",
    address: "258 Walnut St, OR",
    dateOfBirth: "1994-12-05",
    joiningDate: "2023-05-01",
    department: "Engineering",
    manager: "Emily Davis",
    role: "QA Engineer",
    employmentType: "Full-time",
    status: "inactive",
    salary: 72000,
  },
];

export const leaveRequests: LeaveRequest[] = [
  {
    id: "1",
    employeeId: "1",
    employeeName: "James Wilson",
    type: "casual",
    startDate: "2024-03-15",
    endDate: "2024-03-17",
    reason: "Family event",
    status: "pending",
    appliedDate: "2024-03-10",
  },
  {
    id: "2",
    employeeId: "2",
    employeeName: "Sophia Martinez",
    type: "sick",
    startDate: "2024-03-12",
    endDate: "2024-03-13",
    reason: "Not feeling well",
    status: "approved",
    appliedDate: "2024-03-11",
  },
  {
    id: "3",
    employeeId: "3",
    employeeName: "Liam Brown",
    type: "paid",
    startDate: "2024-04-01",
    endDate: "2024-04-05",
    reason: "Vacation",
    status: "pending",
    appliedDate: "2024-03-20",
  },
  {
    id: "4",
    employeeId: "5",
    employeeName: "Noah Anderson",
    type: "wfh",
    startDate: "2024-03-18",
    endDate: "2024-03-18",
    reason: "Internet installation at home",
    status: "approved",
    appliedDate: "2024-03-15",
  },
  {
    id: "5",
    employeeId: "4",
    employeeName: "Olivia Taylor",
    type: "casual",
    startDate: "2024-03-25",
    endDate: "2024-03-26",
    reason: "Personal work",
    status: "rejected",
    appliedDate: "2024-03-22",
  },
];

export const payrollRecords: PayrollRecord[] = [
  {
    id: "1",
    employeeId: "1",
    employeeName: "James Wilson",
    month: "March 2024",
    basicSalary: 7083,
    allowances: 1500,
    bonus: 500,
    deductions: 900,
    netSalary: 8183,
    paymentDate: "2024-03-28",
    status: "paid",
  },
  {
    id: "2",
    employeeId: "2",
    employeeName: "Sophia Martinez",
    month: "March 2024",
    basicSalary: 6500,
    allowances: 1200,
    bonus: 0,
    deductions: 800,
    netSalary: 6900,
    paymentDate: "2024-03-28",
    status: "paid",
  },
  {
    id: "3",
    employeeId: "3",
    employeeName: "Liam Brown",
    month: "March 2024",
    basicSalary: 7666,
    allowances: 1800,
    bonus: 1000,
    deductions: 1100,
    netSalary: 9366,
    paymentDate: "2024-03-28",
    status: "pending",
  },
  {
    id: "4",
    employeeId: "4",
    employeeName: "Olivia Taylor",
    month: "March 2024",
    basicSalary: 6250,
    allowances: 1000,
    bonus: 0,
    deductions: 750,
    netSalary: 6500,
    paymentDate: "2024-03-28",
    status: "paid",
  },
  {
    id: "5",
    employeeId: "5",
    employeeName: "Noah Anderson",
    month: "March 2024",
    basicSalary: 5833,
    allowances: 800,
    bonus: 0,
    deductions: 600,
    netSalary: 6033,
    paymentDate: "2024-03-28",
    status: "pending",
  },
];

export const assets: Asset[] = [
  {
    id: "1",
    assetId: "AST001",
    name: 'MacBook Pro 16"',
    type: "laptop",
    serialNumber: "MBP-2024-001",
    purchaseDate: "2024-01-15",
    status: "assigned",
    condition: "excellent",
    assignedTo: "1",
    assignedEmployeeName: "James Wilson",
  },
  {
    id: "2",
    assetId: "AST002",
    name: 'Dell Monitor 27"',
    type: "monitor",
    serialNumber: "DM-2024-001",
    purchaseDate: "2024-01-15",
    status: "assigned",
    condition: "good",
    assignedTo: "1",
    assignedEmployeeName: "James Wilson",
  },
  {
    id: "3",
    assetId: "AST003",
    name: "iPhone 15 Pro",
    type: "mobile",
    serialNumber: "IP-2024-001",
    purchaseDate: "2024-02-01",
    status: "assigned",
    condition: "excellent",
    assignedTo: "3",
    assignedEmployeeName: "Liam Brown",
  },
  {
    id: "4",
    assetId: "AST004",
    name: "ThinkPad X1 Carbon",
    type: "laptop",
    serialNumber: "TP-2024-001",
    purchaseDate: "2023-08-10",
    status: "available",
    condition: "good",
  },
  {
    id: "5",
    assetId: "AST005",
    name: "Company Van",
    type: "vehicle",
    serialNumber: "VH-2024-001",
    purchaseDate: "2023-06-01",
    status: "assigned",
    condition: "fair",
    assignedTo: "7",
    assignedEmployeeName: "Ethan Garcia",
  },
  {
    id: "6",
    assetId: "AST006",
    name: "Standing Desk",
    type: "equipment",
    serialNumber: "SD-2024-001",
    purchaseDate: "2024-01-20",
    status: "maintenance",
    condition: "fair",
  },
];

export const projects: Project[] = [
  {
    id: "1",
    projectId: "PRJ001",
    name: "E-Commerce Platform",
    client: "TechCorp Inc.",
    startDate: "2024-01-15",
    endDate: "2024-06-30",
    status: "active",
    progress: 65,
  },
  {
    id: "2",
    projectId: "PRJ002",
    name: "Mobile Banking App",
    client: "FinServ Ltd.",
    startDate: "2024-02-01",
    endDate: "2024-08-31",
    status: "active",
    progress: 40,
  },
  {
    id: "3",
    projectId: "PRJ003",
    name: "HR Portal Redesign",
    client: "Internal",
    startDate: "2024-03-01",
    endDate: "2024-05-15",
    status: "active",
    progress: 25,
  },
  {
    id: "4",
    projectId: "PRJ004",
    name: "Data Analytics Dashboard",
    client: "DataViz Co.",
    startDate: "2023-09-01",
    endDate: "2024-02-28",
    status: "completed",
    progress: 100,
  },
];

export const tasks: Task[] = [
  {
    id: "1",
    projectId: "1",
    title: "Design product catalog",
    description: "Create UI for product listing and details",
    assignedTo: "2",
    assignedEmployeeName: "Sophia Martinez",
    dueDate: "2024-04-15",
    status: "in_progress",
  },
  {
    id: "2",
    projectId: "1",
    title: "Implement payment gateway",
    description: "Integrate Stripe for payments",
    assignedTo: "1",
    assignedEmployeeName: "James Wilson",
    dueDate: "2024-05-01",
    status: "todo",
  },
  {
    id: "3",
    projectId: "2",
    title: "User authentication flow",
    description: "Build login and registration",
    assignedTo: "3",
    assignedEmployeeName: "Liam Brown",
    dueDate: "2024-04-10",
    status: "done",
  },
  {
    id: "4",
    projectId: "2",
    title: "Dashboard UI",
    description: "Design and build the main dashboard",
    assignedTo: "5",
    assignedEmployeeName: "Noah Anderson",
    dueDate: "2024-04-20",
    status: "in_progress",
  },
  {
    id: "5",
    projectId: "3",
    title: "Wireframes",
    description: "Create wireframes for new HR portal",
    assignedTo: "2",
    assignedEmployeeName: "Sophia Martinez",
    dueDate: "2024-03-20",
    status: "review",
  },
];

export const documents: Document[] = [
  {
    id: "1",
    name: "Offer Letter - James Wilson",
    type: "offer_letter",
    employeeId: "1",
    employeeName: "James Wilson",
    uploadDate: "2022-01-05",
    size: "245 KB",
  },
  {
    id: "2",
    name: "ID Proof - James Wilson",
    type: "id_proof",
    employeeId: "1",
    employeeName: "James Wilson",
    uploadDate: "2022-01-08",
    size: "1.2 MB",
  },
  {
    id: "3",
    name: "Resume - Sophia Martinez",
    type: "resume",
    employeeId: "2",
    employeeName: "Sophia Martinez",
    uploadDate: "2021-06-10",
    size: "380 KB",
  },
  {
    id: "4",
    name: "Contract - Liam Brown",
    type: "contract",
    employeeId: "3",
    employeeName: "Liam Brown",
    uploadDate: "2023-01-28",
    size: "520 KB",
  },
  {
    id: "5",
    name: "Certificate - Noah Anderson",
    type: "certificate",
    employeeId: "5",
    employeeName: "Noah Anderson",
    uploadDate: "2023-08-10",
    size: "190 KB",
  },
];

export const notifications: Notification[] = [
  {
    id: "1",
    title: "Leave Request",
    message: "James Wilson has applied for casual leave",
    type: "leave",
    read: false,
    date: "2024-03-10",
  },
  {
    id: "2",
    title: "Task Assigned",
    message: "You have been assigned to 'Implement payment gateway'",
    type: "task",
    read: false,
    date: "2024-03-09",
  },
  {
    id: "3",
    title: "Payroll Processed",
    message: "March 2024 payroll has been processed",
    type: "payroll",
    read: true,
    date: "2024-03-28",
  },
  {
    id: "4",
    title: "Document Uploaded",
    message: "New contract uploaded for Liam Brown",
    type: "document",
    read: true,
    date: "2024-03-15",
  },
];

export const departments = ["Engineering", "Design", "Marketing", "HR", "Finance", "Administration"];

export const leaveBalances = {
  casual: { total: 12, used: 3, remaining: 9 },
  sick: { total: 10, used: 1, remaining: 9 },
  paid: { total: 15, used: 5, remaining: 10 },
  wfh: { total: 24, used: 8, remaining: 16 },
};
