import streamlit as st
from google import genai

# ---------------------------------------------------------
# SECURITY WARNING: Do NOT share this file publicly once 
# you paste your secret API key below!
# ---------------------------------------------------------
API_KEY = "AIzaSyAu2Uikwfy5kMk2rXkZrzYkx_P-FM6IvMg" # <-- PASTE YOUR KEY HERE

# Setup the Web Page
st.set_page_config(page_title="Friendly Bot", page_icon="🤖")
st.title("🤖 Friendly Bot (Streamlit Edition)")

if API_KEY == "AIzaSyAu2Uikwfy5kMk2rXkZrzYkx_P-FM6IvMgE":
    st.error("⚠️ You need to open app.py and paste your actual Gemini API key on line 5!")
    st.stop()

# Initialize Gemini Client
client = genai.Client(api_key=API_KEY)

# Setup Chat History in Memory
if "messages" not in st.session_state:
    st.session_state.messages = []

# Show old messages on screen
for msg in st.session_state.messages:
    with st.chat_message(msg["role"]):
        st.markdown(msg["content"])

# Handle User Input
if prompt := st.chat_input("What is up?"):
    # Add user message to history and screen
    st.session_state.messages.append({"role": "user", "content": prompt})
    with st.chat_message("user"):
        st.markdown(prompt)

    # Get AI Response
    with st.chat_message("assistant"):
        with st.spinner("Thinking..."):
            try:
                response = client.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=prompt,
                )
                st.markdown(response.text)
                # Save bot response to history
                st.session_state.messages.append({"role": "assistant", "content": response.text})
            except Exception as e:
                st.error(f"Error connecting to AI: {e}")
