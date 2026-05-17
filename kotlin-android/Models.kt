package com.nammamistri.models

data class ConstructionSite(
    val id: String,
    val name: String,
    val location: String,
    val createdAt: Long
)

data class Laborer(
    val id: String,
    val siteId: String,
    val name: String,
    val role: String,
    val dailyRate: Double
)

data class AttendanceRecord(
    val id: String,
    val siteId: String,
    val laborerId: String,
    val date: String,
    val status: String, // "present", "absent", "half-day"
    val advancePaid: Double
)

data class StandardRates(
    val brickRate: Double = 12000.0,
    val cementRate: Double = 450.0,
    val sandRate: Double = 60.0
)
