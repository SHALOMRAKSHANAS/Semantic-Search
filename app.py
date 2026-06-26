import streamlit as st
import requests

st.set_page_config(
    page_title="PDF RAG Chatbot",
    page_icon="📄"
)

st.title("📄 PDF RAG Chatbot")

question = st.text_input(
    "Ask something from PDF..."
)

if st.button("Ask"):

    if question:

        with st.spinner(
            "Thinking..."
        ):

            response = requests.post(
                "http://127.0.0.1:8000/ask",
                json={
                    "question": question
                }
            )

            if response.status_code == 200:

                answer = response.json()[
                    "answer"
                ]

                st.success(
                    "Answer:"
                )

                st.write(answer)

            else:
                st.error(
                    "Server error 😭"
                )