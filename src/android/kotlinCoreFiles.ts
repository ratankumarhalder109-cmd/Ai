import { AndroidProjectFile } from './gradleAndManifestFiles';

export const KOTLIN_CORE_FILES: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/yesmin/ai/YesminApplication.kt',
    layer: 'Application Core',
    language: 'kotlin',
    content: `package com.yesmin.ai

import android.app.Application
import com.yesmin.ai.actions.AndroidActionExecutor
import com.yesmin.ai.calling.PhoneCallManager
import com.yesmin.ai.commands.CommandRouter
import com.yesmin.ai.contacts.ContactsRepository
import com.yesmin.ai.elevenlabs.ElevenLabsTtsManager
import com.yesmin.ai.gemini.GeminiRepository
import com.yesmin.ai.memory.MemoryRepository
import com.yesmin.ai.memory.YesminDatabase
import com.yesmin.ai.messaging.MessagingManager
import com.yesmin.ai.settings.SecureSettingsRepository
import com.yesmin.ai.youtube.YouTubeController

class YesminApplication : Application() {

    lateinit var settingsRepository: SecureSettingsRepository
        private set
    lateinit var memoryRepository: MemoryRepository
        private set
    lateinit var geminiRepository: GeminiRepository
        private set
    lateinit var elevenLabsTtsManager: ElevenLabsTtsManager
        private set
    lateinit var contactsRepository: ContactsRepository
        private set
    lateinit var actionExecutor: AndroidActionExecutor
        private set
    lateinit var phoneCallManager: PhoneCallManager
        private set
    lateinit var messagingManager: MessagingManager
        private set
    lateinit var youTubeController: YouTubeController
        private set
    lateinit var commandRouter: CommandRouter
        private set

    override fun onCreate() {
        super.onCreate()
        settingsRepository = SecureSettingsRepository(this)
        val database = YesminDatabase.getInstance(this)
        memoryRepository = MemoryRepository(database.memoryDao(), settingsRepository)
        geminiRepository = GeminiRepository(this, settingsRepository)
        elevenLabsTtsManager = ElevenLabsTtsManager(this, settingsRepository)
        contactsRepository = ContactsRepository(this)
        actionExecutor = AndroidActionExecutor(this)
        phoneCallManager = PhoneCallManager(this)
        messagingManager = MessagingManager(this)
        youTubeController = YouTubeController(this)
        commandRouter = CommandRouter(
            contactsRepository = contactsRepository,
            actionExecutor = actionExecutor,
            phoneCallManager = phoneCallManager,
            messagingManager = messagingManager,
            youTubeController = youTubeController,
            memoryRepository = memoryRepository
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/settings/SecureSettingsRepository.kt',
    layer: 'Settings (Encrypted)',
    language: 'kotlin',
    content: `package com.yesmin.ai.settings

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

/**
 * Stores Gemini credentials and ElevenLabs credentials in completely separate
 * EncryptedSharedPreferences vaults. API keys are never hardcoded or logged.
 */
class SecureSettingsRepository(context: Context) {

    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val geminiPrefs: SharedPreferences = EncryptedSharedPreferences.create(
        context,
        "yesmin_gemini_secure_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    private val elevenLabsPrefs: SharedPreferences = EncryptedSharedPreferences.create(
        context,
        "yesmin_elevenlabs_secure_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    private val appPrefs: SharedPreferences =
        context.getSharedPreferences("yesmin_app_preferences", Context.MODE_PRIVATE)

    fun getGeminiApiKey(): String =
        geminiPrefs.getString(KEY_GEMINI_API, "")?.trim().orEmpty()

    fun saveGeminiApiKey(apiKey: String) {
        geminiPrefs.edit().putString(KEY_GEMINI_API, apiKey.trim()).apply()
    }

    fun getElevenLabsApiKey(): String =
        elevenLabsPrefs.getString(KEY_ELEVENLABS_API, "")?.trim().orEmpty()

    fun getElevenLabsVoiceId(): String =
        elevenLabsPrefs.getString(KEY_ELEVENLABS_VOICE_ID, DEFAULT_VOICE_ID)?.trim()
            .takeUnless { it.isNullOrEmpty() } ?: DEFAULT_VOICE_ID

    fun saveElevenLabsSettings(apiKey: String, voiceId: String) {
        elevenLabsPrefs.edit()
            .putString(KEY_ELEVENLABS_API, apiKey.trim())
            .putString(KEY_ELEVENLABS_VOICE_ID, voiceId.trim().ifEmpty { DEFAULT_VOICE_ID })
            .apply()
    }

    fun isMemoryEnabled(): Boolean = appPrefs.getBoolean(KEY_MEMORY_ENABLED, true)

    fun setMemoryEnabled(enabled: Boolean) {
        appPrefs.edit().putBoolean(KEY_MEMORY_ENABLED, enabled).apply()
    }

    companion object {
        private const val KEY_GEMINI_API = "gemini_api_key"
        private const val KEY_ELEVENLABS_API = "elevenlabs_api_key"
        private const val KEY_ELEVENLABS_VOICE_ID = "elevenlabs_voice_id"
        private const val KEY_MEMORY_ENABLED = "memory_enabled"
        const val DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/voice/SpeechRecognizerManager.kt',
    layer: 'Voice / STT',
    language: 'kotlin',
    content: `package com.yesmin.ai.voice

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.core.content.ContextCompat
import com.yesmin.ai.R
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.util.Locale

class SpeechRecognizerManager(private val context: Context) {

    private var speechRecognizer: SpeechRecognizer? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var continuousMode = false
    private var isListeningInternal = false

    private val _rmsDb = MutableStateFlow(0f)
    val rmsDb: StateFlow<Float> = _rmsDb

    private val _partialText = MutableStateFlow("")
    val partialText: StateFlow<String> = _partialText

    var onResult: ((String) -> Unit)? = null
    var onErrorMessage: ((String) -> Unit)? = null
    var onListeningStateChanged: ((Boolean) -> Unit)? = null

    fun hasMicrophonePermission(): Boolean =
        ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED

    fun startListening(continuous: Boolean = true) {
        continuousMode = continuous
        if (!hasMicrophonePermission()) {
            onErrorMessage?.invoke(context.getString(R.string.err_mic_permission))
            return
        }

        mainHandler.post {
            if (!SpeechRecognizer.isRecognitionAvailable(context)) {
                onErrorMessage?.invoke("Speech recognition service is unavailable on this device.")
                return@post
            }

            if (speechRecognizer == null) {
                speechRecognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
                    setRecognitionListener(createListener())
                }
            }

            if (isListeningInternal) return@post

            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(
                    RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                    RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                )
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            }

            isListeningInternal = true
            onListeningStateChanged?.invoke(true)
            speechRecognizer?.startListening(intent)
        }
    }

    fun stopListening() {
        continuousMode = false
        mainHandler.post {
            isListeningInternal = false
            _rmsDb.value = 0f
            _partialText.value = ""
            onListeningStateChanged?.invoke(false)
            speechRecognizer?.stopListening()
        }
    }

    fun destroy() {
        mainHandler.post {
            continuousMode = false
            isListeningInternal = false
            speechRecognizer?.destroy()
            speechRecognizer = null
        }
    }

    private fun createListener() = object : RecognitionListener {
        override fun onReadyForSpeech(params: Bundle?) {}
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(rmsdB: Float) {
            _rmsDb.value = rmsdB.coerceIn(0f, 12f) / 12f
        }
        override fun onBufferReceived(buffer: ByteArray?) {}
        override fun onEndOfSpeech() {
            isListeningInternal = false
            _rmsDb.value = 0f
        }
        override fun onError(error: Int) {
            isListeningInternal = false
            _rmsDb.value = 0f
            onListeningStateChanged?.invoke(false)
            val shouldRestart = continuousMode && (
                error == SpeechRecognizer.ERROR_NO_MATCH ||
                    error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                )
            if (shouldRestart) {
                mainHandler.postDelayed({ startListening(continuous = true) }, 300)
            } else if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                onErrorMessage?.invoke(context.getString(R.string.err_mic_permission))
            }
        }
        override fun onResults(results: Bundle?) {
            isListeningInternal = false
            _partialText.value = ""
            val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
            val transcript = matches?.firstOrNull()?.trim().orEmpty()
            if (transcript.isNotEmpty()) {
                onResult?.invoke(transcript)
            } else if (continuousMode) {
                mainHandler.postDelayed({ startListening(continuous = true) }, 250)
            }
        }
        override fun onPartialResults(partialResults: Bundle?) {
            val partial = partialResults
                ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                ?.firstOrNull()
                .orEmpty()
            _partialText.value = partial
        }
        override fun onEvent(eventType: Int, params: Bundle?) {}
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/gemini/GeminiRepository.kt',
    layer: 'Gemini AI Engine',
    language: 'kotlin',
    content: `package com.yesmin.ai.gemini

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import com.yesmin.ai.R
import com.yesmin.ai.commands.ActionCategory
import com.yesmin.ai.commands.AssistantIntentResponse
import com.yesmin.ai.memory.MemoryEntity
import com.yesmin.ai.settings.SecureSettingsRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class GeminiRepository(
    private val context: Context,
    private val settingsRepository: SecureSettingsRepository
) {
    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()

    private val modelName = "gemini-4-hydrogen"

    fun isNetworkAvailable(): Boolean {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    suspend fun generateAssistantResponse(
        userText: String,
        memories: List<MemoryEntity>,
        pendingSummary: String?,
        liveCallMode: Boolean
    ): Result<AssistantIntentResponse> = withContext(Dispatchers.IO) {
        if (!isNetworkAvailable()) {
            return@withContext Result.failure(
                IllegalStateException(context.getString(R.string.err_no_internet))
            )
        }

        val apiKey = settingsRepository.getGeminiApiKey()
        if (apiKey.isEmpty()) {
            return@withContext Result.failure(
                IllegalStateException(context.getString(R.string.err_gemini_unavailable))
            )
        }

        val memoryBlock = if (memories.isEmpty()) {
            "No saved memories."
        } else {
            memories.joinToString("\\n") { "- [\${it.category}] \${it.content}" }
        }

        val systemInstruction = """
            You are YESMIN, a futuristic JARVIS-inspired Android personal AI voice assistant.
            Respond concisely in the user's language (English, Hindi, or natural Hinglish), addressing the user respectfully as "Sir" when natural.
            \${if (liveCallMode) "Live Call Mode is active: reply in 1-2 short natural sentences." else ""}
            Saved Memories:
            $memoryBlock
            \${if (pendingSummary != null) "Pending confirmation: $pendingSummary" else ""}
            Classify actionCategory strictly as one of:
            CHAT, OPEN_APP, CALL_CONTACT, SEND_MESSAGE, PLAY_YOUTUBE, CAMERA, IMAGE_ANALYSIS, MEMORY, SETTINGS, SYSTEM_ACTION.
        """.trimIndent()

        val schema = JSONObject().apply {
            put("type", "OBJECT")
            put("properties", JSONObject().apply {
                put("reply", JSONObject().put("type", "STRING"))
                put("actionCategory", JSONObject().put("type", "STRING"))
                put("appName", JSONObject().put("type", "STRING"))
                put("contactName", JSONObject().put("type", "STRING"))
                put("messageText", JSONObject().put("type", "STRING"))
                put("youtubeQuery", JSONObject().put("type", "STRING"))
                put("requiresConfirmation", JSONObject().put("type", "BOOLEAN"))
                put("confirmationDecision", JSONObject().put("type", "STRING"))
                put("memoryFact", JSONObject().put("type", "STRING"))
                put("memoryCategory", JSONObject().put("type", "STRING"))
            })
            put("required", JSONArray().put("reply").put("actionCategory"))
        }

        val bodyJson = JSONObject().apply {
            put("systemInstruction", JSONObject().put("parts", JSONArray().put(JSONObject().put("text", systemInstruction))))
            put("contents", JSONArray().put(
                JSONObject().put("parts", JSONArray().put(JSONObject().put("text", userText)))
            ))
            put("generationConfig", JSONObject().apply {
                put("responseMimeType", "application/json")
                put("responseSchema", schema)
            })
        }

        val request = Request.Builder()
            .url("https://generativelanguage.googleapis.com/v1beta/models/$modelName:generateContent")
            .addHeader("x-goog-api-key", apiKey)
            .post(bodyJson.toString().toRequestBody("application/json".toMediaType()))
            .build()

        runCatching {
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    throw IllegalStateException(context.getString(R.string.err_gemini_unavailable))
                }
                val rawBody = response.body?.string().orEmpty()
                val root = JSONObject(rawBody)
                val text = root
                    .getJSONArray("candidates")
                    .getJSONObject(0)
                    .getJSONObject("content")
                    .getJSONArray("parts")
                    .getJSONObject(0)
                    .getString("text")

                val parsed = JSONObject(text)
                val catStr = parsed.optString("actionCategory", "CHAT")
                val category = ActionCategory.entries.find { it.name == catStr } ?: ActionCategory.CHAT

                AssistantIntentResponse(
                    reply = parsed.optString("reply", "Sir, samajh gaya."),
                    actionCategory = category,
                    appName = parsed.optString("appName").takeIf { it.isNotBlank() },
                    contactName = parsed.optString("contactName").takeIf { it.isNotBlank() },
                    messageText = parsed.optString("messageText").takeIf { it.isNotBlank() },
                    youtubeQuery = parsed.optString("youtubeQuery").takeIf { it.isNotBlank() },
                    requiresConfirmation = parsed.optBoolean("requiresConfirmation", false),
                    confirmationDecision = parsed.optString("confirmationDecision", "NONE"),
                    memoryFact = parsed.optString("memoryFact").takeIf { it.isNotBlank() },
                    memoryCategory = parsed.optString("memoryCategory", "Fact")
                )
            }
        }.recoverCatching {
            throw IllegalStateException(context.getString(R.string.err_gemini_unavailable))
        }
    }

    suspend fun analyzeImageBase64(
        base64Image: String,
        mimeType: String,
        question: String
    ): Result<String> = withContext(Dispatchers.IO) {
        if (!isNetworkAvailable()) {
            return@withContext Result.failure(
                IllegalStateException(context.getString(R.string.err_no_internet))
            )
        }
        val apiKey = settingsRepository.getGeminiApiKey()
        if (apiKey.isEmpty()) {
            return@withContext Result.failure(
                IllegalStateException(context.getString(R.string.err_gemini_unavailable))
            )
        }

        val parts = JSONArray().apply {
            put(JSONObject().put("inlineData", JSONObject().apply {
                put("mimeType", mimeType)
                put("data", base64Image)
            }))
            put(JSONObject().put("text", "$question\\nRespond accurately as YESMIN, addressing the user respectfully as Sir."))
        }

        val bodyJson = JSONObject().apply {
            put("contents", JSONArray().put(JSONObject().put("parts", parts)))
        }

        val request = Request.Builder()
            .url("https://generativelanguage.googleapis.com/v1beta/models/$modelName:generateContent")
            .addHeader("x-goog-api-key", apiKey)
            .post(bodyJson.toString().toRequestBody("application/json".toMediaType()))
            .build()

        runCatching {
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    throw IllegalStateException(context.getString(R.string.err_gemini_unavailable))
                }
                val root = JSONObject(response.body?.string().orEmpty())
                root.getJSONArray("candidates")
                    .getJSONObject(0)
                    .getJSONObject("content")
                    .getJSONArray("parts")
                    .getJSONObject(0)
                    .getString("text")
            }
        }.recoverCatching {
            throw IllegalStateException(context.getString(R.string.err_gemini_unavailable))
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/elevenlabs/ElevenLabsTtsManager.kt',
    layer: 'ElevenLabs TTS',
    language: 'kotlin',
    content: `package com.yesmin.ai.elevenlabs

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import com.yesmin.ai.R
import com.yesmin.ai.settings.SecureSettingsRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.io.File
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume

class ElevenLabsTtsManager(
    private val context: Context,
    private val settingsRepository: SecureSettingsRepository
) {
    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()

    private var mediaPlayer: MediaPlayer? = null

    suspend fun speak(text: String): Result<Unit> {
        val apiKey = settingsRepository.getElevenLabsApiKey()
        val voiceId = settingsRepository.getElevenLabsVoiceId()

        if (apiKey.isEmpty() || text.isBlank()) {
            return Result.failure(
                IllegalStateException(context.getString(R.string.err_elevenlabs_unavailable))
            )
        }

        val audioFileResult = withContext(Dispatchers.IO) {
            runCatching {
                val payload = JSONObject().apply {
                    put("text", text)
                    put("model_id", "eleven_multilingual_v2")
                    put("voice_settings", JSONObject().apply {
                        put("stability", 0.52)
                        put("similarity_boost", 0.78)
                    })
                }

                val request = Request.Builder()
                    .url("https://api.elevenlabs.io/v1/text-to-speech/$voiceId")
                    .addHeader("xi-api-key", apiKey)
                    .addHeader("Accept", "audio/mpeg")
                    .post(payload.toString().toRequestBody("application/json".toMediaType()))
                    .build()

                client.newCall(request).execute().use { response ->
                    if (!response.isSuccessful) {
                        throw IllegalStateException(
                            context.getString(R.string.err_elevenlabs_unavailable)
                        )
                    }
                    val bytes = response.body?.bytes()
                        ?: throw IllegalStateException(
                            context.getString(R.string.err_elevenlabs_unavailable)
                        )
                    val tempFile = File.createTempFile("yesmin_tts_", ".mp3", context.cacheDir)
                    tempFile.writeBytes(bytes)
                    tempFile
                }
            }
        }

        val file = audioFileResult.getOrElse {
            return Result.failure(
                IllegalStateException(context.getString(R.string.err_elevenlabs_unavailable))
            )
        }

        return playFile(file)
    }

    private suspend fun playFile(file: File): Result<Unit> =
        suspendCancellableCoroutine { continuation ->
            stop()
            try {
                val player = MediaPlayer().apply {
                    setAudioAttributes(
                        AudioAttributes.Builder()
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                            .setUsage(AudioAttributes.USAGE_ASSISTANT)
                            .build()
                    )
                    setDataSource(file.absolutePath)
                    setOnCompletionListener {
                        it.release()
                        mediaPlayer = null
                        file.delete()
                        if (continuation.isActive) continuation.resume(Result.success(Unit))
                    }
                    setOnErrorListener { mp, _, _ ->
                        mp.release()
                        mediaPlayer = null
                        file.delete()
                        if (continuation.isActive) {
                            continuation.resume(
                                Result.failure(
                                    IllegalStateException(
                                        context.getString(R.string.err_elevenlabs_unavailable)
                                    )
                                )
                            )
                        }
                        true
                    }
                    prepare()
                    start()
                }
                mediaPlayer = player

                continuation.invokeOnCancellation {
                    stop()
                    file.delete()
                }
            } catch (_: Exception) {
                file.delete()
                if (continuation.isActive) {
                    continuation.resume(
                        Result.failure(
                            IllegalStateException(
                                context.getString(R.string.err_elevenlabs_unavailable)
                            )
                        )
                    )
                }
            }
        }

    fun stop() {
        mediaPlayer?.let { player ->
            try {
                if (player.isPlaying) player.stop()
                player.release()
            } catch (_: Exception) {
            }
        }
        mediaPlayer = null
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/memory/MemoryEntity.kt',
    layer: 'Memory (Room)',
    language: 'kotlin',
    content: `package com.yesmin.ai.memory

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "memories")
data class MemoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val category: String,
    val content: String,
    val createdAt: Long = System.currentTimeMillis()
)
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/memory/MemoryDao.kt',
    layer: 'Memory (Room)',
    language: 'kotlin',
    content: `package com.yesmin.ai.memory

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface MemoryDao {
    @Query("SELECT * FROM memories ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<MemoryEntity>>

    @Query("SELECT * FROM memories ORDER BY createdAt DESC LIMIT :limit")
    suspend fun getRecent(limit: Int = 25): List<MemoryEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(entity: MemoryEntity)

    @Query("DELETE FROM memories WHERE id = :id")
    suspend fun deleteById(id: Long)

    @Query("DELETE FROM memories")
    suspend fun clearAll()
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/memory/YesminDatabase.kt',
    layer: 'Memory (Room)',
    language: 'kotlin',
    content: `package com.yesmin.ai.memory

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(entities = [MemoryEntity::class], version = 1, exportSchema = false)
abstract class YesminDatabase : RoomDatabase() {
    abstract fun memoryDao(): MemoryDao

    companion object {
        @Volatile
        private var INSTANCE: YesminDatabase? = null

        fun getInstance(context: Context): YesminDatabase =
            INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    YesminDatabase::class.java,
                    "yesmin_memory.db"
                ).build().also { INSTANCE = it }
            }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/memory/MemoryRepository.kt',
    layer: 'Memory (Room)',
    language: 'kotlin',
    content: `package com.yesmin.ai.memory

import com.yesmin.ai.settings.SecureSettingsRepository
import kotlinx.coroutines.flow.Flow

class MemoryRepository(
    private val dao: MemoryDao,
    private val settings: SecureSettingsRepository
) {
    val memories: Flow<List<MemoryEntity>> = dao.observeAll()

    fun isMemoryEnabled(): Boolean = settings.isMemoryEnabled()

    fun setMemoryEnabled(enabled: Boolean) {
        settings.setMemoryEnabled(enabled)
    }

    suspend fun getActiveMemories(): List<MemoryEntity> =
        if (isMemoryEnabled()) dao.getRecent() else emptyList()

    suspend fun saveFact(category: String, content: String) {
        if (!isMemoryEnabled() || content.isBlank()) return
        dao.insert(MemoryEntity(category = category, content = content.trim()))
    }

    suspend fun deleteMemory(id: Long) = dao.deleteById(id)

    suspend fun clearAll() = dao.clearAll()
}
`,
  },
];
