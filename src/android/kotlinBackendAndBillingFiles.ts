import { AndroidProjectFile } from './gradleAndManifestFiles';

export const KOTLIN_BACKEND_AND_BILLING_FILES: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/yesmin/ai/network/YesminBackendService.kt',
    layer: 'Backend API (HTTPS)',
    language: 'kotlin',
    content: `package com.yesmin.ai.network

import com.yesmin.ai.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.concurrent.TimeUnit

/**
 * Connects over HTTPS to your hosted AI Yesmin AI backend server.
 * API secrets remain strictly on the server and are never packaged inside the APK.
 */
class YesminBackendService(
    private val baseUrl: String = BuildConfig.BACKEND_BASE_URL
) {
    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .build()

    fun streamChat(
        message: String,
        language: String = "en",
        authToken: String? = null
    ): Flow<String> = flow {
        val body = JSONObject().apply {
            put("message", message)
            put("language", language)
        }

        val reqBuilder = Request.Builder()
            .url("$baseUrl/api/chat/stream")
            .post(body.toString().toRequestBody("application/json".toMediaType()))

        if (!authToken.isNullOrBlank()) {
            reqBuilder.addHeader("Authorization", "Bearer $authToken")
        }

        client.newCall(reqBuilder.build()).execute().use { response ->
            if (!response.isSuccessful) {
                throw IllegalStateException("Backend returned HTTP \${response.code}")
            }
            val stream = response.body?.byteStream() ?: return@use
            val reader = BufferedReader(InputStreamReader(stream))
            var line: String?
            while (reader.readLine().also { line = it } != null) {
                val trimmed = line?.trim().orEmpty()
                if (trimmed.startsWith("data:")) {
                    val jsonStr = trimmed.removePrefix("data:").trim()
                    if (jsonStr.isNotEmpty()) {
                        val obj = JSONObject(jsonStr)
                        if (obj.has("error")) {
                            throw IllegalStateException(obj.getString("error"))
                        }
                        if (obj.has("text")) {
                            emit(obj.getString("text"))
                        }
                    }
                }
            }
        }
    }.flowOn(Dispatchers.IO)

    suspend fun analyzePdf(
        pdfBase64: String,
        fileName: String,
        question: String,
        language: String = "en"
    ): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = JSONObject().apply {
                put("pdfBase64", pdfBase64)
                put("fileName", fileName)
                put("question", question)
                put("language", language)
            }
            val request = Request.Builder()
                .url("$baseUrl/api/pdf/analyze")
                .post(payload.toString().toRequestBody("application/json".toMediaType()))
                .build()

            client.newCall(request).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                val json = JSONObject(text)
                if (!resp.isSuccessful) {
                    throw IllegalStateException(json.optString("error", "PDF analysis failed"))
                }
                json.getString("reply")
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/billing/PlayBillingManager.kt',
    layer: 'Premium & Billing',
    language: 'kotlin',
    content: `package com.yesmin.ai.billing

import android.app.Activity
import android.content.Context
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/**
 * Official Google Play BillingClient v7 integration for Yesmin Pro subscriptions.
 */
class PlayBillingManager(context: Context) : PurchasesUpdatedListener {

    private val _isProActive = MutableStateFlow(false)
    val isProActive: StateFlow<Boolean> = _isProActive

    private val _billingMessage = MutableStateFlow<String?>(null)
    val billingMessage: StateFlow<String?> = _billingMessage

    private val billingClient: BillingClient = BillingClient.newBuilder(context)
        .setListener(this)
        .enablePendingPurchases()
        .build()

    fun connectAndRestorePurchases() {
        billingClient.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                    restorePurchases()
                } else {
                    _billingMessage.value = "Google Play Billing unavailable: \${result.debugMessage}"
                }
            }

            override fun onBillingServiceDisconnected() {
                _billingMessage.value = "Billing service disconnected."
            }
        })
    }

    fun restorePurchases() {
        val params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.SUBS)
            .build()

        billingClient.queryPurchasesAsync(params) { result, purchases ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                val active = purchases.any {
                    it.purchaseState == Purchase.PurchaseState.PURCHASED
                }
                _isProActive.value = active
                _billingMessage.value =
                    if (active) "Yesmin Pro restored." else "No active subscriptions found."
            }
        }
    }

    fun launchSubscriptionFlow(activity: Activity, productId: String) {
        val productList = listOf(
            QueryProductDetailsParams.Product.newBuilder()
                .setProductId(productId)
                .setProductType(BillingClient.ProductType.SUBS)
                .build()
        )
        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(productList)
            .build()

        billingClient.queryProductDetailsAsync(params) { billingResult, detailsList ->
            if (billingResult.responseCode == BillingClient.BillingResponseCode.OK &&
                detailsList.isNotEmpty()
            ) {
                launchBilling(activity, detailsList.first())
            } else {
                _billingMessage.value = "Subscription product not configured in Play Console."
            }
        }
    }

    private fun launchBilling(activity: Activity, details: ProductDetails) {
        val offerToken = details.subscriptionOfferDetails?.firstOrNull()?.offerToken ?: return
        val productParams = BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(details)
            .setOfferToken(offerToken)
            .build()

        val flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(listOf(productParams))
            .build()

        billingClient.launchBillingFlow(activity, flowParams)
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: List<Purchase>?) {
        if (result.responseCode == BillingClient.BillingResponseCode.OK && purchases != null) {
            purchases.forEach { purchase ->
                if (purchase.purchaseState == Purchase.PurchaseState.PURCHASED &&
                    !purchase.isAcknowledged
                ) {
                    val ackParams = AcknowledgePurchaseParams.newBuilder()
                        .setPurchaseToken(purchase.purchaseToken)
                        .build()
                    billingClient.acknowledgePurchase(ackParams) {
                        _isProActive.value = true
                    }
                }
            }
        }
    }
}
`,
  },
];
