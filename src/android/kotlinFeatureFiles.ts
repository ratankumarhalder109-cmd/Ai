import { AndroidProjectFile } from './gradleAndManifestFiles';

export const KOTLIN_FEATURE_FILES: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/yesmin/ai/commands/CommandModels.kt',
    layer: 'Command System',
    language: 'kotlin',
    content: `package com.yesmin.ai.commands

enum class ActionCategory {
    CHAT,
    OPEN_APP,
    CALL_CONTACT,
    SEND_MESSAGE,
    PLAY_YOUTUBE,
    CAMERA,
    IMAGE_ANALYSIS,
    MEMORY,
    SETTINGS,
    SYSTEM_ACTION
}

data class AssistantIntentResponse(
    val reply: String,
    val actionCategory: ActionCategory,
    val appName: String? = null,
    val contactName: String? = null,
    val messageText: String? = null,
    val youtubeQuery: String? = null,
    val requiresConfirmation: Boolean = false,
    val confirmationDecision: String = "NONE",
    val memoryFact: String? = null,
    val memoryCategory: String = "Fact"
)

sealed class PendingConfirmation {
    abstract val summary: String

    data class PhoneCall(
        val contactName: String,
        val phoneNumber: String,
        override val summary: String = "Call $contactName ($phoneNumber)"
    ) : PendingConfirmation()

    data class WhatsAppMessage(
        val contactName: String,
        val phoneNumber: String?,
        val messageText: String,
        override val summary: String = "WhatsApp $contactName: $messageText"
    ) : PendingConfirmation()
}

data class CommandExecutionOutcome(
    val statusMessage: String? = null,
    val pendingConfirmation: PendingConfirmation? = null,
    val openVisionCamera: Boolean = false,
    val openImageAnalysis: Boolean = false,
    val openSettings: Boolean = false
)
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/commands/CommandRouter.kt',
    layer: 'Command System',
    language: 'kotlin',
    content: `package com.yesmin.ai.commands

import com.yesmin.ai.actions.AndroidActionExecutor
import com.yesmin.ai.calling.PhoneCallManager
import com.yesmin.ai.contacts.ContactsRepository
import com.yesmin.ai.memory.MemoryRepository
import com.yesmin.ai.messaging.MessagingManager
import com.yesmin.ai.youtube.YouTubeController

class CommandRouter(
    private val contactsRepository: ContactsRepository,
    private val actionExecutor: AndroidActionExecutor,
    private val phoneCallManager: PhoneCallManager,
    private val messagingManager: MessagingManager,
    private val youTubeController: YouTubeController,
    private val memoryRepository: MemoryRepository
) {
    suspend fun route(
        intent: AssistantIntentResponse,
        currentPending: PendingConfirmation?
    ): CommandExecutionOutcome {
        intent.memoryFact?.let { fact ->
            memoryRepository.saveFact(intent.memoryCategory, fact)
        }

        if (currentPending != null && intent.actionCategory == ActionCategory.SYSTEM_ACTION) {
            return when (intent.confirmationDecision.uppercase()) {
                "CONFIRMED" -> executeConfirmed(currentPending)
                "CANCELLED" -> CommandExecutionOutcome(
                    statusMessage = "Action cancelled.",
                    pendingConfirmation = null
                )
                else -> CommandExecutionOutcome(pendingConfirmation = currentPending)
            }
        }

        return when (intent.actionCategory) {
            ActionCategory.OPEN_APP -> {
                val app = intent.appName.orEmpty()
                val launched = actionExecutor.openAppByName(app)
                CommandExecutionOutcome(
                    statusMessage = if (launched) "Opening $app" else "$app is not installed."
                )
            }

            ActionCategory.PLAY_YOUTUBE -> {
                val query = intent.youtubeQuery ?: intent.appName.orEmpty()
                youTubeController.searchAndPlay(query)
                CommandExecutionOutcome(statusMessage = "Searching YouTube: $query")
            }

            ActionCategory.CALL_CONTACT -> {
                val contactName = intent.contactName.orEmpty()
                val contact = contactsRepository.findContactByName(contactName)
                if (contact == null) {
                    CommandExecutionOutcome(
                        statusMessage = "Contact $contactName not found or READ_CONTACTS permission missing."
                    )
                } else {
                    CommandExecutionOutcome(
                        pendingConfirmation = PendingConfirmation.PhoneCall(
                            contactName = contact.name,
                            phoneNumber = contact.phoneNumber
                        )
                    )
                }
            }

            ActionCategory.SEND_MESSAGE -> {
                val contactName = intent.contactName.orEmpty()
                val msg = intent.messageText.orEmpty()
                val contact = contactsRepository.findContactByName(contactName)
                CommandExecutionOutcome(
                    pendingConfirmation = PendingConfirmation.WhatsAppMessage(
                        contactName = contact?.name ?: contactName,
                        phoneNumber = contact?.phoneNumber,
                        messageText = msg
                    )
                )
            }

            ActionCategory.CAMERA -> CommandExecutionOutcome(openVisionCamera = true)
            ActionCategory.IMAGE_ANALYSIS -> CommandExecutionOutcome(openImageAnalysis = true)
            ActionCategory.SETTINGS -> CommandExecutionOutcome(openSettings = true)
            ActionCategory.CHAT, ActionCategory.MEMORY, ActionCategory.SYSTEM_ACTION ->
                CommandExecutionOutcome()
        }
    }

    private fun executeConfirmed(pending: PendingConfirmation): CommandExecutionOutcome =
        when (pending) {
            is PendingConfirmation.PhoneCall -> {
                val result = phoneCallManager.placeCall(pending.phoneNumber)
                CommandExecutionOutcome(statusMessage = result, pendingConfirmation = null)
            }
            is PendingConfirmation.WhatsAppMessage -> {
                val result = messagingManager.openWhatsAppComposer(
                    phoneNumber = pending.phoneNumber,
                    message = pending.messageText
                )
                CommandExecutionOutcome(statusMessage = result, pendingConfirmation = null)
            }
        }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/actions/AndroidActionExecutor.kt',
    layer: 'Android Actions',
    language: 'kotlin',
    content: `package com.yesmin.ai.actions

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager

class AndroidActionExecutor(private val context: Context) {

    private val knownPackages = mapOf(
        "youtube" to "com.google.android.youtube",
        "whatsapp" to "com.whatsapp",
        "chrome" to "com.android.chrome",
        "maps" to "com.google.android.apps.maps",
        "gmail" to "com.google.android.gm",
        "camera" to "com.android.camera",
        "settings" to "com.android.settings"
    )

    fun openAppByName(appName: String): Boolean {
        val normalized = appName.trim().lowercase()
        val pm = context.packageManager

        val mappedPkg = knownPackages.entries.firstOrNull { normalized.contains(it.key) }?.value
        val targetPackage = mappedPkg ?: findInstalledPackageByLabel(pm, normalized)

        if (targetPackage != null) {
            val launchIntent = pm.getLaunchIntentForPackage(targetPackage)?.apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            if (launchIntent != null) {
                context.startActivity(launchIntent)
                return true
            }
        }
        return false
    }

    private fun findInstalledPackageByLabel(pm: PackageManager, query: String): String? {
        val mainIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = pm.queryIntentActivities(mainIntent, 0)
        return apps.firstOrNull { resolveInfo ->
            val label = resolveInfo.loadLabel(pm).toString().lowercase()
            label.contains(query)
        }?.activityInfo?.packageName
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/contacts/ContactsRepository.kt',
    layer: 'Contacts',
    language: 'kotlin',
    content: `package com.yesmin.ai.contacts

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.provider.ContactsContract
import androidx.core.content.ContextCompat

data class PhoneContact(
    val name: String,
    val phoneNumber: String
)

class ContactsRepository(private val context: Context) {

    fun hasContactsPermission(): Boolean =
        ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_CONTACTS
        ) == PackageManager.PERMISSION_GRANTED

    fun findContactByName(query: String): PhoneContact? {
        if (!hasContactsPermission() || query.isBlank()) return null

        val projection = arrayOf(
            ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
            ContactsContract.CommonDataKinds.Phone.NUMBER
        )
        val selection = "\${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} LIKE ?"
        val args = arrayOf("%\${query.trim()}%")

        context.contentResolver.query(
            ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
            projection,
            selection,
            args,
            null
        )?.use { cursor ->
            if (cursor.moveToFirst()) {
                val name = cursor.getString(0).orEmpty()
                val number = cursor.getString(1).orEmpty()
                if (name.isNotBlank() && number.isNotBlank()) {
                    return PhoneContact(name = name, phoneNumber = number)
                }
            }
        }
        return null
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/calling/PhoneCallManager.kt',
    layer: 'Calling',
    language: 'kotlin',
    content: `package com.yesmin.ai.calling

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.core.content.ContextCompat

class PhoneCallManager(private val context: Context) {

    fun placeCall(phoneNumber: String): String {
        val cleanNumber = phoneNumber.trim()
        if (cleanNumber.isEmpty()) return "Invalid phone number."

        val hasCallPermission = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.CALL_PHONE
        ) == PackageManager.PERMISSION_GRANTED

        val action = if (hasCallPermission) Intent.ACTION_CALL else Intent.ACTION_DIAL
        val intent = Intent(action, Uri.parse("tel:$cleanNumber")).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)

        return if (hasCallPermission) {
            "Calling $cleanNumber"
        } else {
            "CALL_PHONE permission not granted; opened Dialer for $cleanNumber"
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/calling/YesminInCallService.kt',
    layer: 'Calling (InCallService)',
    language: 'kotlin',
    content: `package com.yesmin.ai.calling

import android.Manifest
import android.app.role.RoleManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.telecom.Call
import android.telecom.InCallService
import android.telecom.TelecomManager
import android.telecom.VideoProfile
import androidx.core.content.ContextCompat

/**
 * Architecture for the Incoming Call Assistant.
 * Platform limitation notice:
 * - On Android 10+, receiving InCallService callbacks requires the user to set YESMIN
 *   as the default Phone app (RoleManager.ROLE_DIALER).
 * - Programmatic call answering via TelecomManager.acceptRingingCall() requires
 *   ANSWER_PHONE_CALLS runtime permission on Android 8+.
 */
class YesminInCallService : InCallService() {

    override fun onCallAdded(call: Call) {
        super.onCallAdded(call)
        activeCall = call
        val number = call.details?.handle?.schemeSpecificPart ?: "Unknown"
        onIncomingCallerDetected?.invoke(number)
    }

    override fun onCallRemoved(call: Call) {
        super.onCallRemoved(call)
        if (activeCall == call) activeCall = null
    }

    companion object {
        var activeCall: Call? = null
        var onIncomingCallerDetected: ((String) -> Unit)? = null

        fun isDefaultDialer(context: Context): Boolean {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val roleManager = context.getSystemService(RoleManager::class.java)
                roleManager?.isRoleHeld(RoleManager.ROLE_DIALER) == true
            } else {
                val telecom = context.getSystemService(Context.TELECOM_SERVICE) as TelecomManager
                telecom.defaultDialerPackage == context.packageName
            }
        }

        fun answerActiveCallSafely(context: Context): Boolean {
            val call = activeCall
            if (call != null) {
                call.answer(VideoProfile.STATE_AUDIO_ONLY)
                return true
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val hasPerm = ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.ANSWER_PHONE_CALLS
                ) == PackageManager.PERMISSION_GRANTED
                if (hasPerm) {
                    val telecom =
                        context.getSystemService(Context.TELECOM_SERVICE) as TelecomManager
                    @Suppress("DEPRECATION")
                    telecom.acceptRingingCall()
                    return true
                }
            }
            return false
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/messaging/MessagingManager.kt',
    layer: 'Messaging',
    language: 'kotlin',
    content: `package com.yesmin.ai.messaging

import android.content.Context
import android.content.Intent
import android.net.Uri
import java.net.URLEncoder

/**
 * Dispatches messages strictly through official WhatsApp Intents after user confirmation.
 * Never bypasses Android permissions or sends messages silently in the background.
 */
class MessagingManager(private val context: Context) {

    fun openWhatsAppComposer(phoneNumber: String?, message: String): String {
        val encoded = URLEncoder.encode(message, "UTF-8")
        val cleanPhone = phoneNumber?.replace(Regex("[^\\\\d]"), "").orEmpty()

        val uri = if (cleanPhone.isNotEmpty()) {
            Uri.parse("https://wa.me/$cleanPhone?text=$encoded")
        } else {
            Uri.parse("https://wa.me/?text=$encoded")
        }

        val intent = Intent(Intent.ACTION_VIEW, uri).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

        return try {
            context.startActivity(intent)
            "Opened WhatsApp with prepared message."
        } catch (_: Exception) {
            "WhatsApp is not installed on this device."
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/youtube/YouTubeController.kt',
    layer: 'YouTube Control',
    language: 'kotlin',
    content: `package com.yesmin.ai.youtube

import android.content.Context
import android.content.Intent
import android.net.Uri

class YouTubeController(private val context: Context) {

    fun searchAndPlay(query: String) {
        val cleanQuery = query.trim()
        val appIntent = Intent(Intent.ACTION_SEARCH).apply {
            setPackage("com.google.android.youtube")
            putExtra("query", cleanQuery)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

        try {
            context.startActivity(appIntent)
        } catch (_: Exception) {
            val webUri = Uri.parse(
                "https://www.youtube.com/results?search_query=\${Uri.encode(cleanQuery)}"
            )
            val fallbackIntent = Intent(Intent.ACTION_VIEW, webUri).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(fallbackIntent)
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/camera/CameraVisionManager.kt',
    layer: 'Camera Vision',
    language: 'kotlin',
    content: `package com.yesmin.ai.camera

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import java.io.ByteArrayOutputStream

class CameraVisionManager(private val context: Context) {

    private var imageCapture: ImageCapture? = null
    private var isCameraActive = false

    fun hasCameraPermission(): Boolean =
        ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.CAMERA
        ) == PackageManager.PERMISSION_GRANTED

    fun isActive(): Boolean = isCameraActive

    fun startCamera(
        lifecycleOwner: LifecycleOwner,
        previewView: PreviewView,
        onError: (String) -> Unit
    ) {
        if (!hasCameraPermission()) {
            onError("Camera permission required hai.")
            return
        }

        val cameraProviderFuture = ProcessCameraProvider.getInstance(context)
        cameraProviderFuture.addListener({
            val cameraProvider = cameraProviderFuture.get()
            val preview = Preview.Builder().build().also {
                it.surfaceProvider = previewView.surfaceProvider
            }
            imageCapture = ImageCapture.Builder()
                .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
                .build()

            try {
                cameraProvider.unbindAll()
                cameraProvider.bindToLifecycle(
                    lifecycleOwner,
                    CameraSelector.DEFAULT_BACK_CAMERA,
                    preview,
                    imageCapture
                )
                isCameraActive = true
            } catch (e: Exception) {
                isCameraActive = false
                onError("Unable to start camera preview.")
            }
        }, ContextCompat.getMainExecutor(context))
    }

    fun captureFrameBase64(onCaptured: (String) -> Unit, onError: (String) -> Unit) {
        val capture = imageCapture
        if (!isCameraActive || capture == null) {
            onError("Camera is not active. Please grant permission and open camera first.")
            return
        }

        capture.takePicture(
            ContextCompat.getMainExecutor(context),
            object : ImageCapture.OnImageCapturedCallback() {
                override fun onCaptureSuccess(image: ImageProxy) {
                    val buffer = image.planes[0].buffer
                    val bytes = ByteArray(buffer.remaining())
                    buffer.get(bytes)
                    image.close()

                    val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                    val out = ByteArrayOutputStream()
                    bitmap.compress(Bitmap.CompressFormat.JPEG, 80, out)
                    val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
                    onCaptured(b64)
                }

                override fun onError(exception: ImageCaptureException) {
                    onError("Failed to capture frame.")
                }
            }
        )
    }

    fun stopCamera() {
        isCameraActive = false
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/vision/ImageAnalysisManager.kt',
    layer: 'Image Analysis',
    language: 'kotlin',
    content: `package com.yesmin.ai.vision

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import com.yesmin.ai.gemini.GeminiRepository
import java.io.ByteArrayOutputStream

class ImageAnalysisManager(
    private val context: Context,
    private val geminiRepository: GeminiRepository
) {
    suspend fun analyzePhotoUri(uri: Uri, question: String): Result<String> {
        val base64 = context.contentResolver.openInputStream(uri)?.use { stream ->
            val bitmap = BitmapFactory.decodeStream(stream)
            val out = ByteArrayOutputStream()
            bitmap.compress(Bitmap.CompressFormat.JPEG, 82, out)
            Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        } ?: return Result.failure(IllegalArgumentException("Could not read selected image."))

        return geminiRepository.analyzeImageBase64(
            base64Image = base64,
            mimeType = "image/jpeg",
            question = question.ifBlank { "Is photo mein kya hai?" }
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/livecall/LiveCallCoordinator.kt',
    layer: 'Live Call & Conversation Loop',
    language: 'kotlin',
    content: `package com.yesmin.ai.livecall

import com.yesmin.ai.commands.CommandRouter
import com.yesmin.ai.commands.PendingConfirmation
import com.yesmin.ai.elevenlabs.ElevenLabsTtsManager
import com.yesmin.ai.gemini.GeminiRepository
import com.yesmin.ai.memory.MemoryRepository
import com.yesmin.ai.voice.SpeechRecognizerManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

enum class AssistantUiState {
    IDLE, LISTENING, THINKING, SPEAKING
}

data class ConversationEntry(
    val id: Long = System.nanoTime(),
    val isUser: Boolean,
    val text: String,
    val actionBadge: String? = null
)

class LiveCallCoordinator(
    private val scope: CoroutineScope,
    private val sttManager: SpeechRecognizerManager,
    private val geminiRepository: GeminiRepository,
    private val ttsManager: ElevenLabsTtsManager,
    private val memoryRepository: MemoryRepository,
    private val commandRouter: CommandRouter
) {
    private val _state = MutableStateFlow(AssistantUiState.IDLE)
    val state: StateFlow<AssistantUiState> = _state

    private val _messages = MutableStateFlow<List<ConversationEntry>>(emptyList())
    val messages: StateFlow<List<ConversationEntry>> = _messages

    private val _liveCallActive = MutableStateFlow(false)
    val liveCallActive: StateFlow<Boolean> = _liveCallActive

    private var continuousConversation = true
    private var pendingConfirmation: PendingConfirmation? = null
    private var activeSpeechJob: Job? = null

    init {
        sttManager.onResult = { transcript ->
            handleUserUtterance(transcript)
        }
        sttManager.onErrorMessage = { err ->
            appendSystemMessage(err)
            _state.value = AssistantUiState.IDLE
        }
    }

    fun startListeningLoop(liveCall: Boolean = false) {
        _liveCallActive.value = liveCall
        continuousConversation = true
        _state.value = AssistantUiState.LISTENING
        sttManager.startListening(continuous = true)
    }

    fun stopAll() {
        continuousConversation = false
        _liveCallActive.value = false
        activeSpeechJob?.cancel()
        ttsManager.stop()
        sttManager.stopListening()
        _state.value = AssistantUiState.IDLE
    }

    fun stopSpeakingOnly() {
        activeSpeechJob?.cancel()
        ttsManager.stop()
        if (continuousConversation) {
            _state.value = AssistantUiState.LISTENING
            sttManager.startListening(continuous = true)
        } else {
            _state.value = AssistantUiState.IDLE
        }
    }

    fun handleUserUtterance(text: String) {
        if (text.isBlank()) return
        sttManager.stopListening()
        _messages.value = _messages.value + ConversationEntry(isUser = true, text = text)
        _state.value = AssistantUiState.THINKING

        activeSpeechJob = scope.launch {
            val memories = memoryRepository.getActiveMemories()
            val result = geminiRepository.generateAssistantResponse(
                userText = text,
                memories = memories,
                pendingSummary = pendingConfirmation?.summary,
                liveCallMode = _liveCallActive.value
            )

            result.onSuccess { intent ->
                val outcome = commandRouter.route(intent, pendingConfirmation)
                pendingConfirmation = outcome.pendingConfirmation

                _messages.value = _messages.value + ConversationEntry(
                    isUser = false,
                    text = intent.reply,
                    actionBadge = intent.actionCategory.name
                )

                _state.value = AssistantUiState.SPEAKING
                val ttsRes = ttsManager.speak(intent.reply)
                ttsRes.onFailure { err ->
                    appendSystemMessage(err.message ?: "Sir, voice service temporarily unavailable hai.")
                }

                if (continuousConversation) {
                    _state.value = AssistantUiState.LISTENING
                    sttManager.startListening(continuous = true)
                } else {
                    _state.value = AssistantUiState.IDLE
                }
            }.onFailure { err ->
                val errMsg = err.message ?: "Sir, Gemini se response nahi aa raha."
                appendSystemMessage(errMsg)
                _state.value = AssistantUiState.IDLE
            }
        }
    }

    private fun appendSystemMessage(msg: String) {
        _messages.value = _messages.value + ConversationEntry(isUser = false, text = msg)
    }
}
`,
  },
];
