import type { Flat, Resident, Staff } from "@/types/domain";
import { at, rng } from "./helpers";

const NAMES = [
  "Priya Nair", "Arjun Mehta", "Kavya Reddy", "Rohan Gupta", "Ananya Iyer", "Vikram Singh", "Meera Pillai", "Sanjay Kulkarni",
  "Divya Menon", "Aditya Rao", "Neha Joshi", "Karthik Subramanian", "Pooja Desai", "Rahul Bhatt", "Sneha Kapoor", "Manoj Verma",
  "Isha Malhotra", "Suresh Babu", "Lakshmi Narayan", "Varun Shetty", "Tanvi Agarwal", "Deepak Chandra", "Shreya Ghosh", "Nikhil Jain",
  "Aarti Patil", "Harish Naidu", "Rekha Sharma", "Gautam Sen", "Swati Bansal", "Prakash Hegde", "Jyoti Mishra", "Ashwin Krishnan",
  "Bhavna Shah", "Sameer Khan", "Anjali Thakur", "Mohan Das", "Ritu Saxena", "Vivek Pandey", "Nandini Rao", "Kiran Kumar",
  "Pallavi Kini", "Rajesh Iyengar", "Sunita Yadav", "Abhishek Roy", "Chitra Venkat", "Dev Malik", "Mala Prabhu", "Yash Trivedi",
  "Smita Kamath", "Tarun Arora", "Usha Rani", "Girish Bhat", "Farah Siddiqui", "Hemant Joshi", "Latha Gowda", "Omkar Patwardhan",
  "Radhika Nambiar", "Sachin Tandon", "Zoya Merchant", "Binoy Thomas",
];

function buildFlats(): Flat[] {
  const flats: Flat[] = [];
  let i = 0;
  for (const tower of ["A", "B"] as const) {
    for (let floor = 1; floor <= 8; floor++) {
      for (let unit = 1; unit <= 4; unit++) {
        i++;
        const number = `${tower}-${floor}${String(unit).padStart(2, "0")}`;
        flats.push({ id: `flat-${number}`, tower, floor, number, bhk: unit <= 2 ? 2 : 3, occupied: (i * 7) % 11 !== 0 });
      }
    }
  }
  return flats;
}

/** Plate numbers for sample vehicles. */
function plate(r: () => number): string {
  const letters = "ABCDEFGHJKLMNPRSTUVWXYZ";
  const l = () => letters[Math.floor(r() * letters.length)];
  return `KA 0${1 + Math.floor(r() * 9)} ${l()}${l()} ${1000 + Math.floor(r() * 8999)}`;
}

const baseFlats = buildFlats();

function buildResidents(): { flats: Flat[]; residents: Resident[] } {
  const r = rng(11);
  const residents: Resident[] = [];
  const flats = baseFlats.map((f) => ({ ...f }));
  const vacant = flats.filter((f) => !f.occupied);
  const occupied = flats.filter((f) => f.occupied);

  occupied.forEach((f, i) => {
    const name = NAMES[i % NAMES.length];
    const vehicles = r() > 0.25 ? [plate(r)] : [];
    if (r() > 0.8) vehicles.push(plate(r));
    residents.push({
      id: `res-${f.number}`,
      name,
      flatNo: f.number,
      kind: i % 3 === 0 ? "tenant" : "owner",
      phone: `98${String(10000000 + Math.floor(r() * 89999999))}`,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
      members: 1 + Math.floor(r() * 5),
      status: "active",
      since: at(-Math.floor(60 + r() * 1400)),
      vehicles,
    });
  });

  // New sign-ups waiting for the committee to approve them. Their flats stay vacant until approved.
  ["Tanya Bose", "Eshan Kohli", "Mitali Rao"].forEach((name, i) => {
    const f = vacant[i];
    if (!f) return;
    residents.push({
      id: `res-${f.number}`,
      name,
      flatNo: f.number,
      kind: i === 1 ? "tenant" : "owner",
      phone: `99${String(10000000 + Math.floor(r() * 89999999))}`,
      email: `${name.toLowerCase().replace(/ /g, ".")}@example.com`,
      members: 2 + i,
      status: "pending",
      since: at(-(i + 1)),
      vehicles: [],
    });
  });

  return { flats, residents };
}

const built = buildResidents();
export const sampleFlats: Flat[] = built.flats;
export const sampleResidents: Resident[] = built.residents;

export const sampleStaff: Staff[] = [
  { id: "stf-1", name: "Ramesh Yadav", role: "Guard", phone: "9845012301", shift: "Day", onDuty: true, joined: at(-900), rating: 4.6, jobsDone: 0, daysPresent: 11 },
  { id: "stf-2", name: "Mahesh Gowda", role: "Guard", phone: "9845012302", shift: "Night", onDuty: false, joined: at(-700), rating: 4.4, jobsDone: 0, daysPresent: 12 },
  { id: "stf-3", name: "Dinesh Thakur", role: "Guard", phone: "9845012303", shift: "Day", onDuty: true, joined: at(-300), rating: 4.1, jobsDone: 0, daysPresent: 10 },
  { id: "stf-4", name: "Salim Pasha", role: "Guard", phone: "9845012304", shift: "Night", onDuty: false, joined: at(-120), rating: 4.3, jobsDone: 0, daysPresent: 11 },
  { id: "stf-5", name: "Suresh Kumar", role: "Plumber", phone: "9845012305", shift: "General", onDuty: true, joined: at(-600), rating: 4.7, jobsDone: 142, daysPresent: 11 },
  { id: "stf-6", name: "Bhaskar Naik", role: "Plumber", phone: "9845012306", shift: "General", onDuty: false, joined: at(-210), rating: 4.2, jobsDone: 58, daysPresent: 9 },
  { id: "stf-7", name: "Imran Sheikh", role: "Electrician", phone: "9845012307", shift: "General", onDuty: true, joined: at(-800), rating: 4.5, jobsDone: 167, daysPresent: 12 },
  { id: "stf-8", name: "Geeta Bai", role: "Housekeeping", phone: "9845012308", shift: "Day", onDuty: true, joined: at(-1000), rating: 4.8, jobsDone: 0, daysPresent: 12 },
  { id: "stf-9", name: "Lalitha Devi", role: "Housekeeping", phone: "9845012309", shift: "Day", onDuty: true, joined: at(-450), rating: 4.5, jobsDone: 0, daysPresent: 11 },
  { id: "stf-10", name: "Munusamy", role: "Gardener", phone: "9845012310", shift: "Day", onDuty: false, joined: at(-380), rating: 4.4, jobsDone: 0, daysPresent: 8 },
  { id: "stf-11", name: "Anil Fernandes", role: "Lift technician", phone: "9845012311", shift: "General", onDuty: false, joined: at(-90), rating: 4.0, jobsDone: 21, daysPresent: 6 },
];

/** Resident name for a flat number, for sample records that refer to a flat. */
export function residentOf(flatNo: string): string {
  return sampleResidents.find((r) => r.flatNo === flatNo)?.name ?? "Resident";
}
