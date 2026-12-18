package com.karthik.universepopup

import android.Manifest
import android.app.StatusBarManager
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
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
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.karthik.universepopup.data.PrefsStore
import com.karthik.universepopup.data.UniverseApi
import com.karthik.universepopup.data.UniverseSnapshot
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    primary = Color(0xFF10B981),
                    surface = Color(0xFF121216),
                    background = Color(0xFF09090B)
                )
            ) {
                CompanionControlScreen()
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CompanionControlScreen() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val lifecycleOwner = LocalLifecycleOwner.current

    var serverUrl by remember { mutableStateOf(PrefsStore.getServerUrl(context)) }
    var secretToken by remember { mutableStateOf(PrefsStore.getToken(context)) }
    var showToken by remember { mutableStateOf(false) }

    var knockEnabled by remember { mutableStateOf(PrefsStore.isKnockEnabled(context)) }
    var sensitivity by remember { mutableIntStateOf(PrefsStore.getKnockSensitivity(context)) }
    var hasOverlay by remember { mutableStateOf(Settings.canDrawOverlays(context)) }

    var isTesting by remember { mutableStateOf(false) }
    var statusText by remember { mutableStateOf<String?>(null) }
    var snapshot by remember { mutableStateOf<UniverseSnapshot?>(PrefsStore.loadCachedSnapshot(context)) }

    val notifPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted && knockEnabled) {
            KnockDetectorService.start(context)
        }
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                hasOverlay = Settings.canDrawOverlays(context)
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = Color(0xFF10B981),
        unfocusedBorderColor = Color(0xFF3F3F46),
        focusedTextColor = Color.White,
        unfocusedTextColor = Color.White,
        focusedLabelColor = Color(0xFF34D399),
        unfocusedLabelColor = Color(0xFFA1A1AA)
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF09090B))
            .safeDrawingPadding()
            .verticalScroll(rememberScrollState())
            .padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = "UNIVERSE COMPANION",
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            letterSpacing = 1.4.sp,
            color = Color(0xFF34D399)
        )
        Text(
            text = "Floating Popup for Nothing Phone (2a)",
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White
        )
        Text(
            text = "Pops up cleanly over GPay, Instagram, or WhatsApp without launching the full browser.",
            fontSize = 13.sp,
            color = Color(0xFFA1A1AA)
        )

        Button(
            onClick = {
                PrefsStore.saveConfig(context, serverUrl, secretToken)
                context.startActivity(
                    Intent(context, QuickPopupActivity::class.java).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                )
            },
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFF10B981),
                contentColor = Color.Black
            )
        ) {
            Text("Test Floating Popup Now", fontSize = 15.sp, fontWeight = FontWeight.Bold)
        }

        // Card 1: Connection Config
        Surface(
            shape = RoundedCornerShape(18.dp),
            color = Color(0xFF121216),
            border = BorderStroke(1.dp, Color(0xFF27272A))
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("1. Connect Your Universe", fontWeight = FontWeight.SemiBold, color = Color.White)

                OutlinedTextField(
                    value = serverUrl,
                    onValueChange = { serverUrl = it },
                    label = { Text("App URL") },
                    singleLine = true,
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = secretToken,
                    onValueChange = { secretToken = it },
                    label = { Text("Webhook Secret Token (from Settings)") },
                    singleLine = true,
                    visualTransformation = if (showToken) VisualTransformation.None else PasswordVisualTransformation(),
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = { showToken = !showToken },
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text(if (showToken) "Hide" else "Show", fontSize = 12.sp, color = Color(0xFFD4D4D8))
                    }

                    Button(
                        enabled = !isTesting,
                        onClick = {
                            PrefsStore.saveConfig(context, serverUrl, secretToken)
                            isTesting = true
                            statusText = "Checking connection..."
                            scope.launch {
                                UniverseApi.fetchSnapshot(context)
                                    .onSuccess { snap ->
                                        isTesting = false
                                        snapshot = snap
                                        statusText = "Connected as ${snap.displayName} · Today ₹${snap.todaySpent} · Safe ₹${snap.safeDailyLimit}/day"
                                    }
                                    .onFailure { err ->
                                        isTesting = false
                                        statusText = "Error: ${err.message ?: "Failed"}"
                                    }
                            }
                        },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1F2937))
                    ) {
                        Text(if (isTesting) "Testing..." else "Save & Test", fontSize = 12.sp, color = Color.White)
                    }
                }

                statusText?.let { msg ->
                    Text(
                        text = msg,
                        fontSize = 12.sp,
                        color = if (msg.startsWith("Error")) Color(0xFFFCA5A5) else Color(0xFF6EE7B7)
                    )
                }

                snapshot?.let { snap ->
                    Text(
                        text = "Live Budget · Today: ₹${snap.todaySpent} · Month: ₹${snap.monthSpent} / ₹${snap.monthlyBudget}",
                        fontSize = 12.sp,
                        color = Color(0xFFA1A1AA)
                    )
                }
            }
        }

        // Card 2: Back-Tap Double Knock Sensor
        Surface(
            shape = RoundedCornerShape(18.dp),
            color = Color(0xFF121216),
            border = BorderStroke(1.dp, Color(0xFF27272A))
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("2. Built-In Back-Tap Detector", fontWeight = FontWeight.SemiBold, color = Color.White)
                        Text(
                            text = "Double-tap the back glass of your Nothing Phone (2a) to pop open the card.",
                            fontSize = 12.sp,
                            color = Color(0xFFA1A1AA)
                        )
                    }
                    Switch(
                        checked = knockEnabled,
                        onCheckedChange = { enable ->
                            if (enable && !Settings.canDrawOverlays(context)) {
                                Toast.makeText(
                                    context,
                                    "First grant 'Display over other apps' permission below",
                                    Toast.LENGTH_LONG
                                ).show()
                                val intent = Intent(
                                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                                    Uri.parse("package:${context.packageName}")
                                )
                                context.startActivity(intent)
                                return@Switch
                            }
                            knockEnabled = enable
                            PrefsStore.setKnockEnabled(context, enable)
                            if (enable) {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                                    ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                                ) {
                                    notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                } else {
                                    KnockDetectorService.start(context)
                                }
                            } else {
                                KnockDetectorService.stop(context)
                            }
                        }
                    )
                }

                OutlinedButton(
                    onClick = {
                        val intent = Intent(
                            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                            Uri.parse("package:${context.packageName}")
                        )
                        context.startActivity(intent)
                    },
                    shape = RoundedCornerShape(10.dp)
                ) {
                    Text(
                        text = if (hasOverlay) "Display Over Apps: Granted" else "Grant 'Display Over Other Apps' Permission",
                        fontSize = 12.sp,
                        color = if (hasOverlay) Color(0xFF6EE7B7) else Color(0xFFFDE68A)
                    )
                }

                Text("Tap Sensitivity", fontSize = 12.sp, color = Color(0xFFA1A1AA))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(1 to "Gentle", 2 to "Balanced", 3 to "Firm").forEach { (lvl, name) ->
                        FilterChip(
                            selected = sensitivity == lvl,
                            onClick = {
                                sensitivity = lvl
                                PrefsStore.setKnockSensitivity(context, lvl)
                            },
                            label = { Text(name, fontSize = 12.sp) }
                        )
                    }
                }
            }
        }

        // Card 3: Zero-Battery Native Triggers
        Surface(
            shape = RoundedCornerShape(18.dp),
            color = Color(0xFF121216),
            border = BorderStroke(1.dp, Color(0xFF27272A))
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("3. Zero-Battery Native Shortcuts", fontWeight = FontWeight.SemiBold, color = Color.White)
                Text(
                    text = "• Quick Settings Tile: Swipe down notification shade -> Edit -> Add 'Quick Spend & Note'.",
                    fontSize = 12.sp,
                    color = Color(0xFFD4D4D8)
                )
                Text(
                    text = "• Share SMS / GPay: Tap Share on any payment SMS -> choose 'Log to Universe'.",
                    fontSize = 12.sp,
                    color = Color(0xFFD4D4D8)
                )
                Text(
                    text = "• Power / Swipe-Corner Assist: Set Default Digital Assistant app to 'Universe Popup' in Android Settings.",
                    fontSize = 12.sp,
                    color = Color(0xFFD4D4D8)
                )

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        OutlinedButton(
                            onClick = {
                                val sbm = context.getSystemService(StatusBarManager::class.java)
                                sbm?.requestAddTileService(
                                    ComponentName(context, QuickPopupTileService::class.java),
                                    getStringForTile(context),
                                    Icon.createWithResource(context, android.R.drawable.ic_input_add),
                                    context.mainExecutor
                                ) { }
                            },
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text("Add QS Tile", fontSize = 12.sp, color = Color(0xFF6EE7B7))
                        }
                    }

                    OutlinedButton(
                        onClick = {
                            runCatching {
                                context.startActivity(Intent(Settings.ACTION_VOICE_INPUT_SETTINGS))
                            }
                        },
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text("Assistant Settings", fontSize = 12.sp, color = Color(0xFFD4D4D8))
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))
    }
}

private fun getStringForTile(context: android.content.Context): String =
    context.getString(R.string.tile_label)
