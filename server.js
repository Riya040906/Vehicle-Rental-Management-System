console.log("RUNNING THIS SERVER FILE");
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

// ================= CORS =================
const corsOptions = {
  origin: "http://127.0.0.1:5502",
  credentials: true
};

app.use(cors(corsOptions));

console.log("CORS ORIGIN SET TO 5502");

app.use(express.json());

// ================= DB =================
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Riya#E802",
  database: "vehicle_rental_db"
});

db.connect(err => {
  if (err) console.log("DB ERROR:", err);
  else console.log("Connected to MySQL database");
});

// ================= TEST =================
app.get("/test", (req, res) => {
  res.json({ msg: "Server working" });
});

// ================= VEHICLES =================
app.get("/vehicles", (req, res) => {
  let sql = "SELECT * FROM vehicle WHERE 1=1";
  const params = [];

  if (req.query.type) {
    sql += " AND type=?";
    params.push(req.query.type);
  }

  if (req.query.fuel_type) {
    sql += " AND fuel_type=?";
    params.push(req.query.fuel_type);
  }

  if (req.query.brand) {
    sql += " AND brand=?";
    params.push(req.query.brand);
  }

  db.query(sql, params, (err, result) => {
    if (err) return res.status(500).json({ error: "DB error" });
    res.json(result);
  });
});

// ADD VEHICLE
app.post("/vehicles", (req, res) => {
  console.log("LOGIN API HIT", req.body);
  const { vehicle_number, brand, type, fuel_type, rent_per_day, quantity, image_url } = req.body;

  db.query("SELECT * FROM vehicle WHERE vehicle_number=?", [vehicle_number], (err, result) => {
    if (result.length > 0) {
      return res.json({ success: false, message: "Vehicle already exists" });
    }

    db.query(
      `INSERT INTO vehicle (vehicle_number, brand, type, fuel_type, rent_per_day, quantity, image_url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [vehicle_number, brand, type, fuel_type, rent_per_day, quantity, image_url],
      (err) => {
        if (err) return res.status(500).json({ error: "Insert failed" });
        res.json({ success: true });
      }
    );
  });
});

// DELETE VEHICLE
app.delete("/vehicles/:id", (req, res) => {
  db.query("DELETE FROM vehicle WHERE vehicle_id=?", [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: "Delete failed" });
    res.json({ success: true });
  });
});

// UPDATE VEHICLE
app.put("/vehicles/:id", (req, res) => {
  const { vehicle_number, brand, type, fuel_type, rent_per_day, quantity, image_url } = req.body;
  db.query(
    `UPDATE vehicle SET vehicle_number=?, brand=?, type=?, fuel_type=?, rent_per_day=?, quantity=?, image_url=? WHERE vehicle_id=?`,
    [vehicle_number, brand, type, fuel_type, rent_per_day, quantity, image_url, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ error: "Update failed" });
      res.json({ success: true });
    }
  );
});

// ================= LOGIN =================

// ADMIN
app.post("/admin/login", (req, res) => {
  const { email, password } = req.body;
  db.query("SELECT * FROM admin WHERE email=? AND password=?", [email, password], (err, result) => {
    if (result.length > 0) res.json({ success: true, admin: result[0] });
    else res.json({ success: false });
  });
});

// EMPLOYEE
app.post("/employee/login", (req, res) => {
  const { email, password } = req.body;
  db.query("SELECT * FROM employee WHERE email=? AND password=?", [email, password], (err, result) => {
    if (result.length > 0) res.json({ success: true, employee: result[0] });
    else res.json({ success: false });
  });
});

// CUSTOMER
app.post("/customer/login", (req, res) => {
  const { email, password } = req.body;
  db.query("SELECT * FROM customer WHERE email=? AND password=?", [email, password], (err, result) => {
    if (result.length > 0) res.json({ success: true, customer: result[0] });
    else res.json({ success: false });
  });
});

// ================= REGISTER =================
app.post("/customer/add", (req, res) => {
  const { name, email, phone_number, password, license_number } = req.body;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return res.json({ success: false, message: "Invalid email" });

  const phoneRegex = /^[0-9]{10}$/;
  if (!phoneRegex.test(phone_number)) return res.json({ success: false, message: "Invalid phone" });

  db.query("SELECT * FROM customer WHERE email=?", [email], (err, result) => {
    if (result.length > 0) return res.json({ success: false, message: "Email exists" });

    db.query(
      "INSERT INTO customer (name, email, phone, password, license_number) VALUES (?, ?, ?, ?, ?)",
      [name, email, phone_number, password, license_number],
      (err) => {
        if (err) return res.status(500).json({ error: "Insert failed" });
        res.json({ success: true });
      }
    );
  });
});

// ================= BOOKINGS =================

// CREATE BOOKING
app.post("/book", (req, res) => {
  const { customer_id, vehicle_id, employee_id, start_date, end_date } = req.body;

  if (!customer_id || !vehicle_id || !employee_id) {
    return res.status(400).json({ error: "Missing fields" });
  }

  const days = Math.ceil((new Date(end_date) - new Date(start_date)) / (1000 * 60 * 60 * 24)) + 1;

  db.query("SELECT rent_per_day FROM vehicle WHERE vehicle_id=?", [vehicle_id], (err, result) => {
    const total = result[0].rent_per_day * days;

    db.query(
      `INSERT INTO bookings (customer_id, vehicle_id, employee_id, start_date, end_date, total_days, total_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
      [customer_id, vehicle_id, employee_id, start_date, end_date, days, total],
      (err, result) => {
        if (err) return res.status(500).json({ error: "Insert failed" });
        res.json({ success: true, insertId: result.insertId });
      }
    );
  });
});

// EMPLOYEE BOOKINGS
app.get("/bookings/employee/:id", (req, res) => {
  db.query(
    `SELECT b.*, v.brand, c.name AS customer_name
     FROM bookings b
     JOIN vehicle v ON b.vehicle_id = v.vehicle_id
     JOIN customer c ON b.customer_id = c.customer_id
     WHERE b.employee_id = ?`,
    [req.params.id],
    (err, result) => {
      if (err) {
        console.log("EMPLOYEE BOOKINGS ERROR:", err.message);
        return res.status(500).json({ error: "DB error" });
      }
      res.json(result);
    }
  );
});

// CUSTOMER BOOKINGS
app.get("/bookings/:customer_id", (req, res) => {
  db.query(
    `SELECT b.*, v.brand FROM bookings b
     JOIN vehicle v ON b.vehicle_id = v.vehicle_id
     WHERE b.customer_id = ?`,
    [req.params.customer_id],
    (err, result) => {
      if (err) {
        console.log("CUSTOMER BOOKINGS ERROR:", err.message);
        return res.status(500).json({ error: "DB error" });
      }
      res.json(result);
    }
  );
});

// ADMIN BOOKINGS
app.get("/bookings", (req, res) => {
  db.query(
    `SELECT b.*, v.brand, e.name AS employee_name, c.name AS customer_name
     FROM bookings b
     JOIN vehicle v ON b.vehicle_id = v.vehicle_id
     LEFT JOIN employee e ON b.employee_id = e.employee_id
     LEFT JOIN customer c ON b.customer_id = c.customer_id`,
    (err, result) => {
      if (err) {
        console.log("ADMIN BOOKINGS ERROR:", err.message);
        return res.status(500).json({ error: "DB error" });
      }
      res.json(result);
    }
  );
});

// STATUS UPDATE
app.put("/bookings/:id/status", (req, res) => {
  db.query("UPDATE bookings SET status=? WHERE booking_id=?", [req.body.status, req.params.id], () => {
    res.json({ success: true });
  });
});

// CANCEL
app.put("/bookings/:id/cancel", (req, res) => {
  db.query("UPDATE bookings SET status='CANCELLED' WHERE booking_id=?", [req.params.id], () => {
    res.json({ success: true });
  });
});

// UPDATE DATES
app.put("/bookings/:id/update", (req, res) => {
  const { start_date, end_date } = req.body;
  const days = Math.ceil((new Date(end_date) - new Date(start_date)) / (1000 * 60 * 60 * 24)) + 1;

  db.query("SELECT vehicle_id FROM bookings WHERE booking_id=?", [req.params.id], (err, result) => {
    if (err || !result.length) return res.status(500).json({ error: "Booking not found" });
    const vehicleId = result[0].vehicle_id;

    db.query("SELECT rent_per_day FROM vehicle WHERE vehicle_id=?", [vehicleId], (err, vResult) => {
      if (err || !vResult.length) return res.status(500).json({ error: "Vehicle not found" });
      const total = vResult[0].rent_per_day * days;

      db.query(
        "UPDATE bookings SET start_date=?, end_date=?, total_days=?, total_amount=? WHERE booking_id=?",
        [start_date, end_date, days, total, req.params.id],
        () => res.json({ success: true, total_days: days, total_amount: total })
      );
    });
  });
});

// ================= EMPLOYEES =================
app.get("/employees", (req, res) => {
  db.query("SELECT * FROM employee", (err, result) => {
    if (err) {
      console.log("EMPLOYEES ERROR:", err.message);
      return res.status(500).json({ error: "DB error" });
    }
    res.json(result);
  });
});

app.put("/employees/:id/complete-profile", (req, res) => {
  db.query(
    "UPDATE employee SET name=?, phone_number=?, profile_complete=1 WHERE employee_id=?",
    [req.body.name, req.body.phone_number, req.params.id],
    () => res.json({ success: true })
  );
});

// ADD EMPLOYEE
app.post("/employees/add", (req, res) => {
  const { name, email, phone_number, password } = req.body;
  db.query("SELECT * FROM employee WHERE email=?", [email], (err, result) => {
    if (result.length > 0) return res.json({ success: false, message: "Email already exists" });
    db.query(
      "INSERT INTO employee (name, email, phone_number, password, profile_complete) VALUES (?, ?, ?, ?, 1)",
      [name, email, phone_number, password],
      (err) => {
        if (err) return res.status(500).json({ error: "Insert failed" });
        res.json({ success: true });
      }
    );
  });
});

// DELETE EMPLOYEE
app.delete("/employees/:id", (req, res) => {
  db.query("DELETE FROM employee WHERE employee_id=?", [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: "Delete failed" });
    res.json({ success: true });
  });
});

// ================= ANALYTICS =================
app.get("/analytics/monthly-revenue", (req, res) => {
  db.query(
    `SELECT DATE_FORMAT(MIN(start_date), '%b %Y') AS month, SUM(total_amount) AS revenue
     FROM bookings
     WHERE status = 'COMPLETE'
     GROUP BY DATE_FORMAT(start_date, '%Y-%m')
     ORDER BY DATE_FORMAT(start_date, '%Y-%m') ASC`,
    (err, result) => {
      if (err) {
        console.log("ANALYTICS REVENUE ERROR:", err.message);
        return res.json([]);
      }
      res.json(result);
    }
  );
});

app.get("/analytics/top-vehicles", (req, res) => {
  db.query(
    `SELECT v.brand, COUNT(b.booking_id) AS rental_count
     FROM bookings b
     JOIN vehicle v ON b.vehicle_id = v.vehicle_id
     GROUP BY v.brand
     ORDER BY rental_count DESC
     LIMIT 5`,
    (err, result) => {
      if (err) {
        console.log("ANALYTICS TOP VEHICLES ERROR:", err.message);
        return res.json([]);
      }
      res.json(result);
    }
  );
});

// ================= ADMIN =================
app.put("/admin/change-password", (req, res) => {
  const { admin_id, oldPassword, newPassword } = req.body;
  db.query("SELECT * FROM admin WHERE admin_id=? AND password=?", [admin_id, oldPassword], (err, result) => {
    if (!result.length) return res.json({ message: "Old password incorrect" });
    db.query("UPDATE admin SET password=? WHERE admin_id=?", [newPassword, admin_id], (err) => {
      if (err) return res.status(500).json({ message: "Update failed" });
      res.json({ message: "Password changed successfully" });
    });
  });
});

// RESET PASSWORD
app.post("/reset-password", (req, res) => {
  const { email, newPassword } = req.body;

  // Try customer first
  db.query("SELECT * FROM customer WHERE email=?", [email], (err, result) => {
    if (result.length > 0) {
      db.query("UPDATE customer SET password=? WHERE email=?", [newPassword, email], () => {
        return res.json({ success: true, message: "Password reset successfully" });
      });
      return;
    }

    // Try employee
    db.query("SELECT * FROM employee WHERE email=?", [email], (err, result) => {
      if (result.length > 0) {
        db.query("UPDATE employee SET password=? WHERE email=?", [newPassword, email], () => {
          return res.json({ success: true, message: "Password reset successfully" });
        });
        return;
      }

      // Try admin
      db.query("SELECT * FROM admin WHERE email=?", [email], (err, result) => {
        if (result.length > 0) {
          db.query("UPDATE admin SET password=? WHERE email=?", [newPassword, email], () => {
            return res.json({ success: true, message: "Password reset successfully" });
          });
          return;
        }

        res.json({ success: false, message: "Email not found" });
      });
    });
  });
});

// ================= START =================
app.listen(3000, () => {
  console.log("Server running on port 3000");
});