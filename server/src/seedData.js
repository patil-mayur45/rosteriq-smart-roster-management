// Fictional demo data: 34 employees, 4 pods, 25 brands (20 single-employee = 80%).
const names = 'Aarav Mehta,Priya Nair,Rohan Desai,Sneha Kulkarni,Vikram Singh,Ananya Iyer,Karan Joshi,Meera Shah,Aditya Rao,Isha Patel,Rahul Verma,Pooja Jain,Siddharth Kapoor,Neha Gupta,Arjun Reddy,Divya Menon,Manish Yadav,Kavya Pillai,Nikhil Bhat,Riya Sharma,Tanvi Kale,Harsh Vora,Simran Kaur,Yash Pawar,Aditi Ghosh,Varun Malhotra,Shruti Naik,Omkar Patil,Jhanvi Dutta,Kunal Sethi,Anjali Mishra,Devansh Arora,Ritika Bose,Sahil Khan'.split(',');
const brandNames = 'Glowify,Urban Loom,Kisan Fresh,PetPal,Zenith Wear,Aroma Bay,FitFuel,Nestora,BlueLeaf,Craftly,Tiffin Box,Bloomin,Stride Kicks,Velvet Home,Mint Cosmetics,Spice Route,Pixel Toys,Ayu Herbal,Denim Dock,Sip Society,Cozy Cart,Loom and Lane,Brewkart,TechNest,Gadget Guru'.split(',');

export const DEMO_MONTH = '2026-12';

export function seedData() {
  const pods = ['Alpha', 'Bravo', 'Charlie', 'Delta'].map((name, i) => ({ id: `pod-${i}`, name, seq: i }));
  const employees = names.map((name, i) => ({ id: `emp-${i}`, name, podId: `pod-${i % 4}`, isPodLead: i < 4, preferredWeekOff: (i * 3) % 7, active: true, seq: i }));
  const brands = brandNames.map((name, i) => ({ id: `brand-${i}`, name, seq: i }));
  const processes = [], assignments = [];
  const P = (b, name, calendar, minStaff, dayOverrides, emps) => {
    const id = `proc-${processes.length}`;
    processes.push({ id, brandId: `brand-${b}`, name, calendar, minStaff, dayOverrides, dateOverrides: {}, seq: processes.length });
    emps.forEach((e) => assignments.push({ id: `asg-${assignments.length}`, employeeId: `emp-${e}`, processId: id, seq: assignments.length }));
  };
  // 20 single-employee brands: one owner handles every process of the brand.
  for (let i = 0; i < 20; i++) {
    // Craftly (i = 9) is deliberately a 7-day brand with one owner so the demo shows an unavoidable conflict.
    const cal = i === 9 ? 'EXCEPT_HOLIDAYS' : i % 3 === 1 ? 'EXCEPT_HOLIDAYS' : 'EXCEPT_SUN_HOLIDAYS';
    const dw = cal === 'EXCEPT_HOLIDAYS' && i !== 9 ? { 6: 0 } : {}; // Saturday not required for these brands
    P(i, 'CS', cal, 1, dw, [i]);
    if (i % 2 === 0) P(i, 'ACC', cal, 1, dw, [i]);
    if (i % 3 === 0) P(i, 'NDR', cal, 1, dw, [i]);
  }
  // 5 multi-employee brands: separate processes, shared processes, a min-staff-2 process, one employee on two brands.
  P(20, 'CS', 'ALL_365', 1, {}, [20, 21]); P(20, 'ACC', 'EXCEPT_SUN_HOLIDAYS', 1, {}, [22]);
  P(21, 'CS', 'EXCEPT_HOLIDAYS', 2, { 0: 1 }, [23, 24, 25]); P(21, 'NDR', 'EXCEPT_SUN_HOLIDAYS', 1, {}, [25]);
  P(22, 'CS', 'ALL_365', 1, {}, [26, 27]); P(22, 'Retention', 'EXCEPT_SUN_HOLIDAYS', 1, {}, [28]);
  P(23, 'CS', 'EXCEPT_SUN_HOLIDAYS', 1, {}, [29]); P(23, 'ACC', 'EXCEPT_SUN_HOLIDAYS', 1, {}, [30]); P(23, 'NDR', 'EXCEPT_SUN_HOLIDAYS', 1, {}, [31, 33]);
  P(24, 'CS', 'ALL_365', 1, {}, [32, 33]);
  const holidays = [['2026-11-08', 'Diwali'], ['2026-11-24', 'Guru Nanak Jayanti'], ['2026-12-25', 'Christmas'], ['2027-01-01', 'New Year'], ['2027-01-26', 'Republic Day']].map(([date, name], i) => ({ id: `hol-${i}`, date, name, seq: i }));
  const leaves = [['emp-21', '2026-12-14', 'L'], ['emp-24', '2026-12-18', 'C'], ['emp-27', '2026-12-23', 'L']].map(([employeeId, date, type], i) => ({ id: `lv-${i}`, employeeId, date, type, seq: i }));
  return { pods, employees, brands, processes, assignments, holidays, leaves };
}
