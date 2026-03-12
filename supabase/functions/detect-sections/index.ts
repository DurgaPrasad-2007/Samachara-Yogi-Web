import { createClient } from "https://esm.sh/@supabase/supabase-js@2.98.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { page_id, image_url, page_width, page_height } = await req.json();

    if (!page_id || !image_url) {
      return new Response(
        JSON.stringify({ success: false, error: "page_id and image_url are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({ success: false, error: "LOVABLE_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    console.log("Detecting sections for page:", page_id, "image:", image_url);

    // Call AI vision model to detect article sections
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a newspaper page layout analyzer. Given a newspaper page image, detect all distinct article/news sections and return their bounding box coordinates.

The image dimensions are: width=${page_width || 800}px, height=${page_height || 1100}px.

Return a JSON array of sections. Each section should have:
- "x": left position in pixels (integer)
- "y": top position in pixels (integer)  
- "width": width in pixels (integer)
- "height": height in pixels (integer)
- "label": a short descriptive label like "Main Headline", "Top Story", "Advertisement", "Photo Story", "Column", "Sports", "Weather", etc.

Rules:
- Detect ALL distinct article sections, headlines, photos with captions, advertisements
- Sections should NOT overlap significantly
- Cover the entire page - don't miss any content areas
- Minimum section size: 50x50 pixels
- Return ONLY the JSON array, no other text
- Typically a newspaper page has 5-15 distinct sections`
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this newspaper page and detect all article sections. Return ONLY a JSON array of bounding boxes."
              },
              {
                type: "image_url",
                image_url: { url: image_url }
              }
            ]
          }
        ],
        temperature: 0.1,
        max_tokens: 4096,
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI API error:", aiResponse.status, errText);
      return new Response(
        JSON.stringify({ success: false, error: `AI API error: ${aiResponse.status}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content || "";
    console.log("AI response:", content.substring(0, 500));

    // Parse the JSON array from the response
    let sections: any[] = [];
    try {
      // Extract JSON from response (handle markdown code blocks)
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        sections = JSON.parse(jsonMatch[0]);
      }
    } catch (parseErr) {
      console.error("Failed to parse AI response:", parseErr);
      return new Response(
        JSON.stringify({ success: false, error: "Failed to parse section detection results" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!Array.isArray(sections) || sections.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: "No sections detected" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Delete existing sections for this page (re-detection)
    await supabase.from("cropped_sections").delete().eq("page_id", page_id);

    // Insert detected sections
    const insertData = sections
      .filter((s: any) => s.x >= 0 && s.y >= 0 && s.width >= 50 && s.height >= 50)
      .map((s: any) => ({
        page_id,
        x: Math.round(s.x),
        y: Math.round(s.y),
        width: Math.round(s.width),
        height: Math.round(s.height),
        label: s.label || "Article",
        image_url: image_url, // Full page image URL
      }));

    const { error: insertError } = await supabase.from("cropped_sections").insert(insertData);
    if (insertError) {
      console.error("Insert error:", insertError);
      return new Response(
        JSON.stringify({ success: false, error: insertError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Detected and saved ${insertData.length} sections for page ${page_id}`);

    return new Response(
      JSON.stringify({ success: true, sections_count: insertData.length, sections: insertData }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
