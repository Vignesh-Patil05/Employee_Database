const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { poolPromise } = require('./db');

const app = express();
app.use(express.json());

app.use(bodyParser.json());
app.use(cors());

const port = process.env.PORT || 5000;

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

//get all employees
app.get('/api/employees', async (req, res) => {
  try {
     const [rows] = await poolPromise.query('SELECT * FROM employee');
     res.status(200).json({
        success: true,
        empData: rows
  });
}
    catch (err) {
    console.error('DB query error:', err);
    res.status(500).json({
        success: false,
        message:"Internal server error",
        error: err.message
     });
  }
});

//get employees by id
app.get('/api/employees/:id', async (req, res) => {
  try {
     const { id } = req.params;
     
     if(isNaN(id)){
        return res.status(400).json({
            success: false,
            message: "Invalid employee ID format"
        });
     }

     const [rows] = 
      await poolPromise
      .query('SELECT * FROM employee WHERE Employee_id = ?',[id]);
      
       if (rows.length === 0) {
        return res.status(404).json({
            success:false,
            message: "Employee not found"
        });
       }

       res.status(200).json({
        success: true,
        empData: rows[0]
  });
}
    catch (err) {
    console.error('DB query error:', err);
    res.status(500).json({
        success: false,
        message:"Internal server error",
        error: err.message
     });
  }
});

//Add new employee PostAPI

app.post('/api/employees', async (req, res) => {
try{
   const {Employee_id, Employee_name, Mobile_Number, Department, Salary} = req.body;
   if(!Employee_name || !Mobile_Number || !Department || !Salary) {
    return res.status(400).json({
        success: false,
        message: "All Fields are required"
    });
   }

   let sql_query;
   let params;

   if(!isNaN(Employee_id)){
    sql_query = 'INSERT INTO employee (Employee_id, Employee_name, Mobile_Number, Department, Salary) VALUES (?, ?, ?, ?, ?)';
     params = [Employee_id, Employee_name, Mobile_Number, Department, Salary];
   }
   else{
    sql_query = `
      INSERT INTO employee (Employee_name, Mobile_Number, Department, Salary)
      VALUES (?, ?, ?, ?)
    `;
    params = [Employee_name, Mobile_Number, Department, Salary];

   }

   const [result] = await poolPromise.query(sql_query, params);
   res.status(201).json({
      success: true,
      message: "Employee added successfully",
      affectedRows: result.affectedRows,
      empData: {
        Employee_id: result.insertId,
        Employee_name,
        Mobile_Number,
        Department,
        Salary
      }
   });
}
catch(err) {
    console.error("DB query error:", err);
    res.status(500).json({
        success: false ,
        message: "Internal Server Error" ,
        error: err.message
    });
}
});


//update employee using PUT API
app.put('/api/employees/:id', async (req, res) => {
  try{
    const { id } = req.params; // requesting employee ID from the URL
    const { Employee_name, Mobile_Number, Department, Salary } = req.body;    
    //getting all the inputs given by the user
    const empId = Number(id); //converting id to number
    //checking if ID is in correct format
    if(isNaN(empId)){
        return res.status(400).json({
            succss: false,
            message: "Invalid Employee ID format"
        });
    }

    let fields_non_empty = []; //fields which are to be updated
    let values = [];// values to be updated

    if(Employee_name){
        fields_non_empty.push("Employee_name = ?");
        values.push(Employee_name);
    }
    if(Mobile_Number){
        fields_non_empty.push("Mobile_Number = ?");
        values.push(Mobile_Number);
    }
    if(Department){
        fields_non_empty.push("Department = ?");
        values.push(Department);
    }
    if(Salary){
        fields_non_empty.push("Salary = ?");
        values.push(Salary);
    }

    if(fields_non_empty.length === 0) {
        return res.status(400).json({
            success: false,
            message: "At least one field is requred to update"
        });
    }
    values.push(id); //adding the employee_id in the end which will used for where clause

    let sql_query = `UPDATE employee SET ${fields_non_empty.join(', ')} WHERE Employee_id = ?`;
    const [result] = await poolPromise.query(sql_query, values);

    if(result.affectedRows === 0) {
        return res.status(404).json({
            success: false,
            message: "Employee id not present in the database"
        });
    }
    
    res.status(200).json({
        success: true,
        message: "Employee updated successfully",
    })
  }
  catch(err) {
     res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: err.message
     });
  }
});


//delete employee using DELETE API
app.delete('/api/employees/:id', async (req, res) => {
    try{
        const { id } = req.params; // requesting employee id from the URL
        const empId = Number(id); // Converting id to number
        
        //checking if ID is in correct format
        if(isNaN(empId)){
            return res.status(400).json({
                success: false,
                message: "Invalid Employee ID format"
            });
        }

        if(empId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Employee ID must be a positive integer"
            });
        }

        let query = "DELETE FROM EMPLOYEE WHERE Employee_id = ?";
        const [result] = await poolPromise.query(query, [empId]);
        
        if(result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Employee ID not present in the database"
            })
        }

        res.status(200).json({
            success: true,
            message: "Employee details deleted successfully",
            affectedRows: result.affectedRows
        })

    }
    catch (err) {
        console.error('DB query error:', err);
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: err.message
        })
    }
});