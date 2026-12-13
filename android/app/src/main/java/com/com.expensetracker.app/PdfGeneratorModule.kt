package com.expensetracker.app

import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.text.TextPaint
import android.text.TextUtils
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class PdfGeneratorModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "PdfGenerator"

  @ReactMethod
  fun generateReportPdf(jsonPayload: String, mode: String, promise: Promise) {
    try {
      val data = JSONObject(jsonPayload)
      val file = buildPdfFile(data)
      val authority = "${reactContext.packageName}.fileprovider"
      val uri = FileProvider.getUriForFile(reactContext, authority, file)

      if (mode == "view") {
        val viewIntent = Intent(Intent.ACTION_VIEW).apply {
          setDataAndType(uri, "application/pdf")
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        try {
          reactContext.startActivity(viewIntent)
        } catch (_: Exception) {
          sharePdfIntent(uri)
        }
      } else {
        sharePdfIntent(uri)
      }

      promise.resolve(file.absolutePath)
    } catch (e: Exception) {
      promise.reject("PDF_ERROR", e.message ?: "Failed to generate PDF", e)
    }
  }

  private fun sharePdfIntent(uri: android.net.Uri) {
    val shareIntent = Intent(Intent.ACTION_SEND).apply {
      type = "application/pdf"
      putExtra(Intent.EXTRA_STREAM, uri)
      putExtra(Intent.EXTRA_SUBJECT, "Business Expense Report")
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    val chooser = Intent.createChooser(shareIntent, "Share Expense Report PDF").apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    reactContext.startActivity(chooser)
  }

  private fun buildPdfFile(data: JSONObject): File {
    val pageWidth = 595
    val pageHeight = 842
    val margin = 28f
    val contentWidth = pageWidth - margin * 2

    val document = PdfDocument()
    var pageNumber = 1
    var pageInfo = PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNumber).create()
    var page = document.startPage(pageInfo)
    var canvas = page.canvas
    var y = margin

    val primaryColor = Color.parseColor("#1E3A8A")
    val lightBlue = Color.parseColor("#EFF6FF")
    val borderColor = Color.parseColor("#CBD5E1")
    val zebraColor = Color.parseColor("#F8FAFC")
    val textColor = Color.parseColor("#0F172A")
    val mutedColor = Color.parseColor("#64748B")
    val greenColor = Color.parseColor("#15803D")

    val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = 0.8f
      color = borderColor
    }

    val titlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.WHITE
      textSize = 16f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val subTitlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.parseColor("#DBEAFE")
      textSize = 9.5f
    }
    val sectionPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = primaryColor
      textSize = 12f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val labelPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = mutedColor
      textSize = 8.5f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val valueBoldPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = textColor
      textSize = 13f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val tableHeaderPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.WHITE
      textSize = 9f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val cellPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = textColor
      textSize = 9f
    }
    val cellBoldPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = textColor
      textSize = 9f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    val greenBoldPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
      color = greenColor
      textSize = 9f
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }

    fun drawPageFooter(c: Canvas, pNum: Int) {
      val footerPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        color = mutedColor
        textSize = 8.5f
      }
      c.drawText("Expense Tracker Report", margin, pageHeight - 16f, footerPaint)
      val pageLabel = "Page $pNum"
      val w = footerPaint.measureText(pageLabel)
      c.drawText(pageLabel, pageWidth - margin - w, pageHeight - 16f, footerPaint)
    }

    fun ensureSpace(neededHeight: Float) {
      if (y + neededHeight > pageHeight - 36f) {
        drawPageFooter(canvas, pageNumber)
        document.finishPage(page)
        pageNumber += 1
        pageInfo = PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNumber).create()
        page = document.startPage(pageInfo)
        canvas = page.canvas
        y = margin
      }
    }

    fun drawEllipsized(
        c: Canvas,
        text: String,
        x: Float,
        baselineY: Float,
        maxWidth: Float,
        paint: TextPaint,
        alignRight: Boolean = false
    ) {
      val clipped = TextUtils.ellipsize(text, paint, maxWidth, TextUtils.TruncateAt.END).toString()
      if (alignRight) {
        val tw = paint.measureText(clipped)
        c.drawText(clipped, x + maxWidth - tw, baselineY, paint)
      } else {
        c.drawText(clipped, x, baselineY, paint)
      }
    }

    // Header Banner
    fillPaint.color = primaryColor
    canvas.drawRoundRect(RectF(margin, y, margin + contentWidth, y + 60f), 8f, 8f, fillPaint)
    canvas.drawText(
        data.optString("title", "Business Expense Report"),
        margin + 14f,
        y + 24f,
        titlePaint
    )
    drawEllipsized(
        canvas,
        data.optString("filterSummary", ""),
        margin + 14f,
        y + 40f,
        contentWidth - 28f,
        subTitlePaint
    )
    drawEllipsized(
        canvas,
        "Generated: ${data.optString("generatedAt", "")}",
        margin + 14f,
        y + 52f,
        contentWidth - 28f,
        subTitlePaint
    )
    y += 72f

    // 3 Summary Cards
    val cardGap = 8f
    val cardW = (contentWidth - cardGap * 2) / 3f
    val cards = listOf(
        Pair("TOTAL EXPENSES", data.optString("totalCount", "0") + " entries"),
        Pair("TOTAL BUSINESS EXPENSE", data.optString("totalAmountFormatted", "₹0")),
        Pair("MEMBERS", data.optString("userCount", "0") + " user(s)")
    )
    for (i in cards.indices) {
      val cx = margin + i * (cardW + cardGap)
      fillPaint.color = lightBlue
      val rect = RectF(cx, y, cx + cardW, y + 46f)
      canvas.drawRoundRect(rect, 6f, 6f, fillPaint)
      canvas.drawRoundRect(rect, 6f, 6f, strokePaint)
      canvas.drawText(cards[i].first, cx + 10f, y + 17f, labelPaint)
      drawEllipsized(canvas, cards[i].second, cx + 10f, y + 36f, cardW - 20f, valueBoldPaint)
    }
    y += 62f

    // User Receivable from Business Table (Kone Business Pase Thi Ketla Levana)
    val userSummaries: JSONArray = data.optJSONArray("userSummaries") ?: JSONArray()
    if (userSummaries.length() > 0) {
      ensureSpace(70f)
      canvas.drawText(
          "Receivable from Business (Kone Business Pase Thi Ketla Levana)",
          margin,
          y + 10f,
          sectionPaint
      )
      y += 20f

      val uColW = floatArrayOf(215f, 80f, 115f, contentWidth - 410f)
      fillPaint.color = primaryColor
      canvas.drawRect(margin, y, margin + contentWidth, y + 22f, fillPaint)
      val uHeaders = arrayOf("User", "Entries", "Total Spent", "Receivable from Business")
      var ux = margin + 6f
      for (i in uHeaders.indices) {
        drawEllipsized(canvas, uHeaders[i], ux, y + 14.5f, uColW[i] - 12f, tableHeaderPaint, i >= 1)
        ux += uColW[i]
      }
      y += 22f

      for (idx in 0 until userSummaries.length()) {
        ensureSpace(22f)
        val item = userSummaries.getJSONObject(idx)
        if (idx % 2 == 1) {
          fillPaint.color = zebraColor
          canvas.drawRect(margin, y, margin + contentWidth, y + 21f, fillPaint)
        }
        canvas.drawLine(margin, y + 21f, margin + contentWidth, y + 21f, strokePaint)

        val totalFormatted = item.optString("totalFormatted", "₹0")
        val vals = arrayOf(
            item.optString("name", "-"),
            item.optString("count", "0"),
            totalFormatted,
            totalFormatted
        )
        var rx = margin + 6f
        for (i in vals.indices) {
          val p = when (i) {
            0 -> cellBoldPaint
            3 -> greenBoldPaint
            else -> cellPaint
          }
          drawEllipsized(canvas, vals[i], rx, y + 14f, uColW[i] - 12f, p, i >= 1)
          rx += uColW[i]
        }
        y += 21f
      }

      // Total row
      ensureSpace(24f)
      fillPaint.color = lightBlue
      canvas.drawRect(margin, y, margin + contentWidth, y + 22f, fillPaint)
      canvas.drawRect(margin, y, margin + contentWidth, y + 22f, strokePaint)
      canvas.drawText("TOTAL", margin + 6f, y + 14.5f, cellBoldPaint)
      drawEllipsized(
          canvas,
          data.optString("totalCount", "0"),
          margin + uColW[0] + 6f,
          y + 14.5f,
          uColW[1] - 12f,
          cellBoldPaint,
          true
      )
      drawEllipsized(
          canvas,
          data.optString("totalAmountFormatted", "₹0"),
          margin + uColW[0] + uColW[1] + 6f,
          y + 14.5f,
          uColW[2] - 12f,
          cellBoldPaint,
          true
      )
      drawEllipsized(
          canvas,
          data.optString("totalAmountFormatted", "₹0"),
          margin + uColW[0] + uColW[1] + uColW[2] + 6f,
          y + 14.5f,
          uColW[3] - 12f,
          greenBoldPaint,
          true
      )
      y += 34f
    }

    // Business-wise User Receivable Summary (if multiple businesses)
    val businessSummaries: JSONArray = data.optJSONArray("businessSummaries") ?: JSONArray()
    if (businessSummaries.length() > 1) {
      ensureSpace(50f)
      canvas.drawText("Business-wise Receivable Breakdown", margin, y + 10f, sectionPaint)
      y += 20f

      for (bIdx in 0 until businessSummaries.length()) {
        val biz = businessSummaries.getJSONObject(bIdx)
        val bUsers = biz.optJSONArray("users") ?: JSONArray()
        ensureSpace(24f + bUsers.length() * 19f)

        fillPaint.color = lightBlue
        canvas.drawRect(margin, y, margin + contentWidth, y + 21f, fillPaint)
        canvas.drawRect(margin, y, margin + contentWidth, y + 21f, strokePaint)
        drawEllipsized(
            canvas,
            biz.optString("businessName", "Business"),
            margin + 8f,
            y + 14f,
            contentWidth - 130f,
            cellBoldPaint
        )
        drawEllipsized(
            canvas,
            "Total: ${biz.optString("totalFormatted", "₹0")}",
            margin + contentWidth - 120f,
            y + 14f,
            112f,
            cellBoldPaint,
            true
        )
        y += 21f

        for (uIdx in 0 until bUsers.length()) {
          ensureSpace(19f)
          val u = bUsers.getJSONObject(uIdx)
          canvas.drawLine(margin, y + 19f, margin + contentWidth, y + 19f, strokePaint)
          drawEllipsized(
              canvas,
              "${u.optString("name", "-")} (${u.optString("count", "0")} entries)",
              margin + 16f,
              y + 13f,
              contentWidth - 150f,
              cellPaint
          )
          drawEllipsized(
              canvas,
              u.optString("totalFormatted", "₹0"),
              margin + contentWidth - 120f,
              y + 13f,
              112f,
              greenBoldPaint,
              true
          )
          y += 19f
        }
        y += 8f
      }
      y += 6f
    }

    // Expense List Table
    val expenses: JSONArray = data.optJSONArray("expenses") ?: JSONArray()
    ensureSpace(64f)
    canvas.drawText("Expense List (${expenses.length()} entries)", margin, y + 10f, sectionPaint)
    y += 20f

    val eColW = floatArrayOf(72f, 155f, 125f, 105f, contentWidth - 457f)
    val eHeaders = arrayOf("Date", "Expense Name", "Business", "Added By", "Amount")

    fun drawExpenseHeader() {
      fillPaint.color = primaryColor
      canvas.drawRect(margin, y, margin + contentWidth, y + 22f, fillPaint)
      var ex = margin + 6f
      for (i in eHeaders.indices) {
        drawEllipsized(canvas, eHeaders[i], ex, y + 14.5f, eColW[i] - 12f, tableHeaderPaint, i == 4)
        ex += eColW[i]
      }
      y += 22f
    }

    drawExpenseHeader()

    if (expenses.length() == 0) {
      ensureSpace(24f)
      canvas.drawText("No expenses recorded for the selected filters.", margin + 8f, y + 15f, cellPaint)
      y += 24f
    } else {
      for (idx in 0 until expenses.length()) {
        if (y + 21f > pageHeight - 36f) {
          drawPageFooter(canvas, pageNumber)
          document.finishPage(page)
          pageNumber += 1
          pageInfo = PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNumber).create()
          page = document.startPage(pageInfo)
          canvas = page.canvas
          y = margin
          drawExpenseHeader()
        }

        val exp = expenses.getJSONObject(idx)
        if (idx % 2 == 1) {
          fillPaint.color = zebraColor
          canvas.drawRect(margin, y, margin + contentWidth, y + 20f, fillPaint)
        }
        canvas.drawLine(margin, y + 20f, margin + contentWidth, y + 20f, strokePaint)

        val rowVals = arrayOf(
            exp.optString("date", "-"),
            exp.optString("expenseName", "-"),
            exp.optString("businessName", "-"),
            exp.optString("addedByName", "-"),
            exp.optString("amountFormatted", "₹0")
        )
        var ex = margin + 6f
        for (i in rowVals.indices) {
          val p = if (i == 4) cellBoldPaint else cellPaint
          drawEllipsized(canvas, rowVals[i], ex, y + 13.5f, eColW[i] - 12f, p, i == 4)
          ex += eColW[i]
        }
        y += 20f
      }

      // Grand Total Footer Row
      ensureSpace(26f)
      fillPaint.color = lightBlue
      canvas.drawRect(margin, y, margin + contentWidth, y + 23f, fillPaint)
      canvas.drawRect(margin, y, margin + contentWidth, y + 23f, strokePaint)
      canvas.drawText("TOTAL", margin + 6f, y + 15.5f, cellBoldPaint)
      drawEllipsized(
          canvas,
          data.optString("totalAmountFormatted", "₹0"),
          margin + contentWidth - eColW[4] + 6f,
          y + 15.5f,
          eColW[4] - 12f,
          cellBoldPaint,
          true
      )
      y += 23f
    }

    drawPageFooter(canvas, pageNumber)
    document.finishPage(page)

    val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
    val outFile = File(reactContext.cacheDir, "Expense_Report_$stamp.pdf")
    FileOutputStream(outFile).use { fos ->
      document.writeTo(fos)
    }
    document.close()

    return outFile
  }
}
