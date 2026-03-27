import { NextResponse } from "next/server";
import { jsPDF } from "jspdf";
import { createRouteHandlerSupabaseClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { canExportPdf } from "@/lib/entitlements";

export async function POST(request) {
  try {
    const supabase = await createRouteHandlerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Authentication required for PDF export." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("users")
      .select("plan")
      .eq("id", user.id)
      .single();

    if (profileError) {
      console.error("PDF profile fetch error:", profileError.message);
      return NextResponse.json(
        { success: false, error: "Failed to verify export access." },
        { status: 500 }
      );
    }

    if (!canExportPdf(profile?.plan)) {
      return NextResponse.json(
        { success: false, error: "Your plan does not include PDF export." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { productName, policyType } = body;
    const policyText = body.policyText || body.text;

    if (!policyText) {
      return NextResponse.json(
        { success: false, error: "policyText or text is required." },
        { status: 400 }
      );
    }

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginLeft = 20;
    const marginRight = 20;
    const marginTop = 25;
    const marginBottom = 25;
    const usableWidth = pageWidth - marginLeft - marginRight;
    let currentY = marginTop;
    let pageNumber = 1;

    const addPageNumber = () => {
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text(
        `Page ${pageNumber}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: "center" }
      );
      doc.setTextColor(0);
    };

    const checkNewPage = (lineHeight = 7) => {
      if (currentY + lineHeight > pageHeight - marginBottom) {
        addPageNumber();
        doc.addPage();
        pageNumber++;
        currentY = marginTop;
      }
    };

    // Title
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    const title = policyType || "Policy Document";
    doc.text(title, pageWidth / 2, currentY, { align: "center" });
    currentY += 10;

    // Subtitle
    if (productName) {
      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      doc.text(`For: ${productName}`, pageWidth / 2, currentY, {
        align: "center",
      });
      doc.setTextColor(0);
      currentY += 10;
    }

    // Divider line
    doc.setDrawColor(200);
    doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
    currentY += 10;

    // Body text
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");

    const lines = doc.splitTextToSize(policyText, usableWidth);

    for (const line of lines) {
      checkNewPage();
      doc.text(line, marginLeft, currentY);
      currentY += 6;
    }

    // Add page number to last page
    addPageNumber();

    // Generate PDF buffer
    const pdfBuffer = Buffer.from(doc.output("arraybuffer"));

    const filename = `${(policyType || "policy").replace(/\s+/g, "_")}.pdf`;

    return new Response(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("PDF generation error:", error.message);
    return NextResponse.json(
      { success: false, error: "Failed to generate PDF." },
      { status: 500 }
    );
  }
}
