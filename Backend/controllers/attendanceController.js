const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");

function validAttendance(date, status) {
    return typeof date === "string" && !Number.isNaN(Date.parse(date)) &&
        ["Present", "Absent", "Leave"].includes(status);
}


// ==========================================
// CREATE ATTENDANCE
// ==========================================
const createAttendance = async (req, res) => {
    try {

        const {
            employeeId,
            date,
            status
        } = req.body;

        if (typeof employeeId !== "string" || !employeeId.trim() || !validAttendance(date, status)) {
            return res.status(400).json({
                success: false,
                message: "Employee ID, date and status are required."
            });
        }

        // Employee can only create own attendance
        if (
            req.user.role !== "Admin" &&
            employeeId.trim().toUpperCase() !==
            req.user.employeeId.toUpperCase()
        ) {
            return res.status(403).json({
                success: false,
                message: "You can only manage your own attendance."
            });
        }

        const normalizedId = employeeId.trim().toUpperCase();
        const employee = normalizedId === req.user.employeeId.toUpperCase()
            ? req.user : await Employee.findOne({ employeeId: normalizedId });
        if (!employee) return res.status(404).json({ success: false, message: "Employee ID was not found." });

        const attendance = new Attendance({ employeeId: normalizedId, employeeName: employee.name, date, status });

        await attendance.save();

        res.status(201).json({
            success: true,
            message: "Attendance saved successfully.",
            data: attendance
        });

    } catch (error) {

        console.error(
            "CREATE ATTENDANCE ERROR:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Server error.",
            error: error.message
        });
    }
};


// ==========================================
// GET ATTENDANCE
// ==========================================
const getAttendance = async (req, res) => {
    try {

        let filter = {};

        // Employee → only own records
        if (req.user.role !== "Admin") {
            filter.employeeId =
                req.user.employeeId.toUpperCase();
        }

        // Admin → all records
        const attendance =
            await Attendance.find(filter)
                .sort({ date: -1 });

        res.status(200).json({
            success: true,
            count: attendance.length,
            data: attendance
        });

    } catch (error) {

        console.error(
            "GET ATTENDANCE ERROR:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Server error."
        });
    }
};


// ==========================================
// DELETE ATTENDANCE
// ==========================================
async function updateAttendance(req, res) {
    const { date, status } = req.body;
    if (!validAttendance(date, status)) {
        return res.status(400).json({ success: false, message: "Enter a valid date and attendance status." });
    }

    try {
        const attendance = await Attendance.findByIdAndUpdate(req.params.id, { date, status }, { new: true, runValidators: true });
        if (!attendance) return res.status(404).json({ success: false, message: "Attendance record not found." });
        return res.json({ success: true, data: attendance });
    } catch (error) {
        if (error.name === "CastError") return res.status(400).json({ success: false, message: "Invalid attendance record ID." });
        return res.status(500).json({ success: false, message: "Unable to update attendance." });
    }
}

const deleteAttendance = async (req, res) => {
    try {

        // Only Admin can delete
        if (req.user.role !== "Admin") {
            return res.status(403).json({
                success: false,
                message: "Only Admin can delete attendance."
            });
        }

        const attendance =
            await Attendance.findById(
                req.params.id
            );

        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        await attendance.deleteOne();

        res.status(200).json({
            success: true,
            message: "Attendance deleted successfully."
        });

    } catch (error) {

        console.error(
            "DELETE ATTENDANCE ERROR:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Server error."
        });
    }
};


module.exports = {
    createAttendance,
    getAttendance,
    updateAttendance,
    deleteAttendance
};