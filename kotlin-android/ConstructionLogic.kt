package com.nammamistri.logic

import kotlin.math.ceil

/**
 * Namma-Mistri Construction Logic (Kotlin Implementation)
 */
object ConstructionLogic {
    
    data class MaterialResult(
        val bricks: Int,
        val cementBags: Int,
        val sandCft: Double,
        val totalVolumeCft: Double
    )

    /**
     * Calculates materials for a brick wall
     * @param lengthFt length in feet
     * @param heightFt height in feet
     * @param thicknessIn thickness in inches (usually 4.5 or 9)
     */
    fun calculateMaterials(
        lengthFt: Double,
        heightFt: Double,
        thicknessIn: Double
    ): MaterialResult {
        val volumeCft = lengthFt * heightFt * (thicknessIn / 12.0)
        
        // standard brick count approx 13.5 per CFT
        val bricksRaw = volumeCft * 13.5
        val bricks = ceil(bricksRaw * 1.05).toInt() // 5% wastage

        // Mortar calculation 1:6 ratio
        val dryMortarVolume = volumeCft * 0.3 * 1.33 
        val cementCft = dryMortarVolume / 7.0
        val sandCft = (dryMortarVolume * 6.0) / 7.0
        
        val cementBags = ceil(cementCft / 1.226).toInt()

        return MaterialResult(
            bricks = bricks,
            cementBags = cementBags,
            sandCft = sandCft,
            totalVolumeCft = volumeCft
        )
    }

    /**
     * Calculates the balance for a laborer based on attendance and advances
     */
    fun calculateLaborBalance(
        laborer: com.nammamistri.models.Laborer,
        attendance: List<com.nammamistri.models.AttendanceRecord>
    ): Double {
        val laborerAttendance = attendance.filter { it.laborerId == laborer.id }
        val earned = laborerAttendance.sumOf { record ->
            when (record.status) {
                "present" -> laborer.dailyRate
                "half-day" -> laborer.dailyRate * 0.5
                else -> 0.0
            }
        }
        val advanced = laborerAttendance.sumOf { it.advancePaid }
        return earned - advanced
    }
}
