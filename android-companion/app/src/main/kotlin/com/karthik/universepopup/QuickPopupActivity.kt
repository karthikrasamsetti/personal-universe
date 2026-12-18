package com.karthik.universepopup

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.speech.RecognizerIntent
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.karthik.universepopup.data.PrefsStore
import com.karthik.universepopup.data.UniverseApi
import com.karthik.universepopup.data.UniverseSnapshot
import kotlinx.coroutines.launch
import org.json.JSONObject

class QuickPopupActivity : ComponentActivity() {

    private var sharedIncomingText by mutableStateOf("")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        sharedIncomingText = extractSharedText(intent)

        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    primary = Color(0xFF10B981),
                    surface = Color(0xFF121216),
                    background = Color(0xFF09090B)
                )
            ) {
                FloatingCaptureOverlay(
                    initialSharedText = sharedIncomingText,
                    onClose = { finish() }
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val incoming = extractSharedText(intent)
        if (incoming.isNotBlank()) {
            sharedIncomingText = incoming
        }
    }

    private fun extractSharedText(intent: Intent?): String {
        if (intent == null) return ""
        val text = intent.getStringExtra(Intent.EXTRA_TEXT)
            ?: intent.getStringExtra("transcript")
            ?: ""
        return text.trim()
    }
}

private enum class CaptureTab(val label: String) {
    SPEND("Spend ₹"),
    NOTE("Daily Note"),
    AI_SPLIT("AI / Voice"),
    HEALTH("Health")
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun FloatingCaptureOverlay(
    initialSharedText: String,
    onClose: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var activeTab by remember {
        mutableStateOf(if (initialSharedText.isNotBlank()) CaptureTab.AI_SPLIT else CaptureTab.SPEND)
    }

    var amountText by remember { mutableStateOf("") }
    var itemTitle by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("Food") }

    var noteText by remember { mutableStateOf("") }
    var transcriptText by remember { mutableStateOf(initialSharedText) }
    var weightText by remember { mutableStateOf("") }
    var stepsText by remember { mutableStateOf("") }

    var isSubmitting by remember { mutableStateOf(false) }
    var statusBanner by remember { mutableStateOf<String?>(null) }
    var snapshot by remember { mutableStateOf(PrefsStore.loadCachedSnapshot(context)) }
    var hasToken by remember { mutableStateOf(PrefsStore.getToken(context).isNotBlank()) }

    val speechLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val matches = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
            val spoken = matches?.firstOrNull()?.trim().orEmpty()
            if (spoken.isNotBlank()) {
                when (activeTab) {
                    CaptureTab.NOTE -> {
                        noteText = if (noteText.isBlank()) spoken else "$noteText\n$spoken"
                    }
                    else -> {
                        activeTab = CaptureTab.AI_SPLIT
                        transcriptText = spoken
                    }
                }
            }
        }
    }

    LaunchedEffect(Unit) {
        hasToken = PrefsStore.getToken(context).isNotBlank()
        if (hasToken) {
            UniverseApi.fetchSnapshot(context).onSuccess { snapshot = it }
        }
    }

    LaunchedEffect(initialSharedText) {
        if (initialSharedText.isNotBlank()) {
            transcriptText = initialSharedText
            activeTab = CaptureTab.AI_SPLIT
        }
    }

    val categories = listOf("Food", "Transport", "Shopping", "Coffee", "Bills", "Health", "Other")
    val quickAmounts = listOf(40 to "Tea/Snack", 120 to "Lunch", 250 to "Auto/Cab", 500 to "Groceries")

    Box(
        modifier = Modifier
            .fillMaxSize()
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                onClick = onClose
            )
            .imePadding()
            .padding(horizontal = 14.dp, vertical = 20.dp),
        contentAlignment = Alignment.Center
    ) {
        Surface(
            modifier = Modifier
                .widthIn(max = 460.dp)
                .fillMaxWidth()
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = {}
                ),
            shape = RoundedCornerShape(24.dp),
            color = Color(0xFF141418),
            tonalElevation = 12.dp,
            shadowElevation = 20.dp,
            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF2B2B33))
        ) {
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "UNIVERSE QUICK POPUP",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 1.2.sp,
                            color = Color(0xFF34D399)
                        )
                        val statLine = snapshot?.let {
                            "Today: ₹${it.todaySpent}  ·  Safe/day: ₹${it.safeDailyLimit}"
                        } ?: if (hasToken) "Loading live budget..." else "Tap Setup below to connect account"
                        Text(
                            text = statLine,
                            fontSize = 12.sp,
                            color = Color(0xFFA1A1AA)
                        )
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                                    putExtra(
                                        RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                                        RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                                    )
                                    putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak expense, weight, or daily note")
                                }
                                runCatching { speechLauncher.launch(intent) }.onFailure {
                                    Toast.makeText(context, "Voice input unavailable on device", Toast.LENGTH_SHORT).show()
                                }
                            },
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text("Mic", fontSize = 12.sp, color = Color(0xFFE4E4E7))
                        }

                        OutlinedButton(
                            onClick = onClose,
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text("Close", fontSize = 12.sp, color = Color(0xFFA1A1AA))
                        }
                    }
                }

                if (!hasToken) {
                    Surface(
                        color = Color(0xFF271B10),
                        shape = RoundedCornerShape(12.dp),
                        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF92400E))
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Paste your Secret Token once to sync live.",
                                fontSize = 12.sp,
                                color = Color(0xFFFDE68A),
                                modifier = Modifier.weight(1f)
                            )
                            Button(
                                onClick = {
                                    context.startActivity(Intent(context, MainActivity::class.java))
                                    onClose()
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFD97706))
                            ) {
                                Text("Setup", fontSize = 12.sp, color = Color.Black)
                            }
                        }
                    }
                }

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    CaptureTab.entries.forEach { tab ->
                        FilterChip(
                            selected = activeTab == tab,
                            onClick = { activeTab = tab; statusBanner = null },
                            label = {
                                Text(
                                    tab.label,
                                    fontSize = 12.sp,
                                    fontWeight = if (activeTab == tab) FontWeight.Bold else FontWeight.Medium
                                )
                            },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = Color(0xFF10B981),
                                selectedLabelColor = Color.Black,
                                containerColor = Color(0xFF1E1E24),
                                labelColor = Color(0xFFD4D4D8)
                            )
                        )
                    }
                }

                HorizontalDivider(color = Color(0xFF27272A))

                val fieldColors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = Color(0xFF10B981),
                    unfocusedBorderColor = Color(0xFF3F3F46),
                    focusedTextColor = Color.White,
                    unfocusedTextColor = Color.White,
                    focusedLabelColor = Color(0xFF34D399),
                    unfocusedLabelColor = Color(0xFFA1A1AA)
                )

                when (activeTab) {
                    CaptureTab.SPEND -> {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = amountText,
                                onValueChange = { ch -> amountText = ch.filter { it.isDigit() } },
                                label = { Text("₹ Amount") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                colors = fieldColors,
                                modifier = Modifier.weight(0.42f)
                            )
                            OutlinedTextField(
                                value = itemTitle,
                                onValueChange = { itemTitle = it },
                                label = { Text("Spent on what?") },
                                singleLine = true,
                                colors = fieldColors,
                                modifier = Modifier.weight(0.58f)
                            )
                        }

                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            quickAmounts.forEach { (presetAmt, presetName) ->
                                FilterChip(
                                    selected = false,
                                    onClick = {
                                        amountText = presetAmt.toString()
                                        if (itemTitle.isBlank()) itemTitle = presetName
                                    },
                                    label = { Text("₹$presetAmt $presetName", fontSize = 11.sp) }
                                )
                            }
                        }

                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            categories.forEach { cat ->
                                FilterChip(
                                    selected = selectedCategory == cat,
                                    onClick = { selectedCategory = cat },
                                    label = { Text(cat, fontSize = 11.sp) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = Color(0xFF065F46),
                                        selectedLabelColor = Color(0xFFA7F3D0)
                                    )
                                )
                            }
                        }
                    }

                    CaptureTab.NOTE -> {
                        OutlinedTextField(
                            value = noteText,
                            onValueChange = { noteText = it },
                            label = { Text("Quick Daily Note (appends to today's card)") },
                            minLines = 3,
                            maxLines = 5,
                            colors = fieldColors,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    CaptureTab.AI_SPLIT -> {
                        OutlinedTextField(
                            value = transcriptText,
                            onValueChange = { transcriptText = it },
                            label = { Text("Anything: 'Spent 180 on dosa, weight 71.2, studied AI RAG'") },
                            minLines = 3,
                            maxLines = 5,
                            colors = fieldColors,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    CaptureTab.HEALTH -> {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = weightText,
                                onValueChange = { weightText = it },
                                label = { Text("Weight (kg)") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                colors = fieldColors,
                                modifier = Modifier.weight(1f)
                            )
                            OutlinedTextField(
                                value = stepsText,
                                onValueChange = { ch -> stepsText = ch.filter { it.isDigit() } },
                                label = { Text("Steps") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                colors = fieldColors,
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }

                statusBanner?.let { msg ->
                    Text(
                        text = msg,
                        fontSize = 12.sp,
                        color = if (msg.startsWith("Error")) Color(0xFFFCA5A5) else Color(0xFF6EE7B7)
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedButton(
                        onClick = {
                            context.startActivity(Intent(context, MainActivity::class.java))
                            onClose()
                        },
                        modifier = Modifier.weight(0.35f),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text("Settings", fontSize = 13.sp, color = Color(0xFFD4D4D8))
                    }

                    Button(
                        enabled = !isSubmitting,
                        onClick = {
                            val payload = when (activeTab) {
                                CaptureTab.SPEND -> {
                                    val amt = amountText.toIntOrNull()
                                    if (amt == null || amt <= 0) {
                                        statusBanner = "Error: Enter a valid ₹ amount"
                                        return@Button
                                    }
                                    JSONObject().apply {
                                        put("mode", "expense")
                                        put("amount", amt)
                                        put("title", itemTitle.trim().ifBlank { selectedCategory })
                                        put("category", selectedCategory)
                                    }
                                }
                                CaptureTab.NOTE -> {
                                    if (noteText.trim().isEmpty()) {
                                        statusBanner = "Error: Write a short note first"
                                        return@Button
                                    }
                                    JSONObject().apply {
                                        put("mode", "note")
                                        put("transcript", noteText.trim())
                                        put("dailyStream", true)
                                    }
                                }
                                CaptureTab.AI_SPLIT -> {
                                    if (transcriptText.trim().isEmpty()) {
                                        statusBanner = "Error: Enter or speak a quick thought"
                                        return@Button
                                    }
                                    JSONObject().apply {
                                        put("transcript", transcriptText.trim())
                                    }
                                }
                                CaptureTab.HEALTH -> {
                                    if (weightText.isBlank() && stepsText.isBlank()) {
                                        statusBanner = "Error: Enter weight or steps"
                                        return@Button
                                    }
                                    JSONObject().apply {
                                        put("mode", "health")
                                        if (weightText.isNotBlank()) put("weightKg", weightText.trim())
                                        stepsText.toIntOrNull()?.let { put("steps", it) }
                                    }
                                }
                            }

                            isSubmitting = true
                            statusBanner = "Syncing to Universe..."
                            scope.launch {
                                UniverseApi.submitCapture(context, payload)
                                    .onSuccess { resp ->
                                        isSubmitting = false
                                        Toast.makeText(context, resp.message, Toast.LENGTH_SHORT).show()
                                        onClose()
                                    }
                                    .onFailure { err ->
                                        isSubmitting = false
                                        statusBanner = "Error: ${err.message ?: "Request failed"}"
                                    }
                            }
                        },
                        modifier = Modifier
                            .weight(0.65f)
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color(0xFF10B981),
                            contentColor = Color.Black
                        )
                    ) {
                        Text(
                            text = if (isSubmitting) "Saving..." else "Save & Sync",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
    }
}
