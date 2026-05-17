package com.nammamistri.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.nammamistri.logic.ConstructionLogic

@Composable
fun ConstructionDashboard() {
    var length by remember { mutableStateOf("10") }
    var height by remember { mutableStateOf("10") }
    
    val result = ConstructionLogic.calculateMaterials(
        length.toDoubleOrNull() ?: 0.0,
        height.toDoubleOrNull() ?: 0.0,
        9.0
    )

    Column(modifier = Modifier.padding(16.dp)) {
        Text(
            text = "NAMMA MISTRI",
            style = MaterialTheme.typography.h5,
            fontWeight = FontWeight.Black,
            color = Color(0xFF1E3A8A)
        )
        
        Spacer(modifier = Modifier.height(16.dp))
        
        Card(
            shape = RoundedCornerShape(12.dp),
            elevation = 4.dp,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                OutlinedTextField(
                    value = length,
                    onValueChange = { length = it },
                    label = { Text("Length (Feet)") },
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(
                    value = height,
                    onValueChange = { height = it },
                    label = { Text("Height (Feet)") },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        Spacer(modifier = Modifier.height(24.dp))

        ResultRow("Bricks", "${result.bricks}")
        ResultRow("Cement", "${result.cementBags} Bags")
        ResultRow("Sand", "${String.format("%.1f", result.sandCft)} CFT")
    }
}

@Composable
fun ResultRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, fontWeight = FontWeight.Medium)
        Text(value, fontWeight = FontWeight.Bold, color = Color(0xFF1E3A8A))
    }
}
