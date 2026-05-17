package com.nammamistri.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.nammamistri.models.Laborer
import com.nammamistri.models.AttendanceRecord

@Composable
fun LaborDiaryScreen(siteId: String) {
    var laborers by remember { mutableStateOf(listOf<Laborer>()) }
    var attendance by remember { mutableStateOf(listOf<AttendanceRecord>()) }
    var showAddDialog by remember { mutableStateOf(false) }

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(onClick = { showAddDialog = true }) {
                Icon(Icons.Default.Add, contentDescription = "Add Worker")
            }
        }
    ) { padding ->
        Column(modifier = Modifier.padding(padding).padding(16.dp)) {
            Text("WORKERS LOG", fontWeight = FontWeight.Black, style = MaterialTheme.typography.h6)
            Spacer(modifier = Modifier.height(16.dp))
            
            LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(laborers) { laborer ->
                    LaborerItem(laborer)
                }
            }
        }
    }

    if (showAddDialog) {
        AddLaborerDialog(
            onDismiss = { showAddDialog = false },
            onAdd = { name, rate ->
                val newLab = Laborer(
                    id = System.currentTimeMillis().toString(),
                    siteId = siteId,
                    name = name,
                    role = "Mason",
                    dailyRate = rate
                )
                laborers = laborers + newLab
                showAddDialog = false
            }
        )
    }
}

@Composable
fun LaborerItem(laborer: Laborer) {
    Card(elevation = 2.dp, shape = androidx.compose.foundation.shape.RoundedCornerShape(12.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column {
                Text(laborer.name, fontWeight = FontWeight.Bold)
                Text(laborer.role, color = Color.Gray, style = MaterialTheme.typography.caption)
            }
            Text("₹${laborer.dailyRate.toInt()}", fontWeight = FontWeight.Black, color = Color(0xFF1E3A8A))
        }
    }
}

@Composable
fun AddLaborerDialog(onDismiss: () -> Unit, onAdd: (String, Double) -> Unit) {
    var name by remember { mutableStateOf("") }
    var rate by remember { mutableStateOf("600") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Add New Worker") },
        text = {
            Column {
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Name") })
                Spacer(modifier = Modifier.height(8.dp))
                OutlinedTextField(value = rate, onValueChange = { rate = it }, label = { Text("Daily Rate") })
            }
        },
        confirmButton = {
            Button(onClick = { onAdd(name, rate.toDoubleOrNull() ?: 600.0) }) {
                Text("ADD")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("CANCEL") }
        }
    )
}
