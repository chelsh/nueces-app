import React from "react";
import { ScrollView, Text, StyleSheet, View } from "react-native";
import { useTheme } from "@/contexts/theme-context";

export default function PrivacyPolicyScreen() {
  const { colors } = useTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.lastUpdated, { color: colors.textTertiary }]}>
        Last Updated: March 27, 2026
      </Text>

      <Text style={[styles.body, { color: colors.textSecondary }]}>
        JellyDrop (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to protecting your
        privacy. This Privacy Policy explains how we collect, use, and safeguard
        your information when you use our mobile application.
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        1. Information We Collect
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        <Text style={styles.bold}>Account Information:</Text> When you create an
        account, we assign you a randomly generated username. You may optionally
        provide an email address for account recovery purposes.
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        <Text style={styles.bold}>User Content:</Text> We collect the posts,
        comments, and chat messages you create within the app.
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        <Text style={styles.bold}>Usage Data:</Text> We may collect basic usage
        information such as app interactions to improve our service.
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        2. How We Use Your Information
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        We use the information we collect to:{"\n"}- Provide, maintain, and
        improve the app{"\n"}- Enable communication between users{"\n"}- Send
        verification codes to your email (if provided){"\n"}- Ensure the
        security and integrity of our service
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        3. Data Sharing
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        We do not sell, trade, or rent your personal information to third
        parties. We do not use any third-party analytics or advertising services.
        Your posts and comments are visible to other users of the app. Chat
        messages are only visible to the participants of the conversation.
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        4. Data Storage and Security
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        Your data is stored on secure servers. We implement reasonable security
        measures to protect your information. However, no method of electronic
        transmission or storage is 100% secure.
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        5. Data Retention
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        Posts are automatically removed from the public feed after 24 hours but
        remain accessible on your profile. You may delete your posts at any
        time. Account data is retained until you choose to delete your account.
        {"\n\n"}When you delete your account, your profile is deactivated and
        you will no longer be able to log in or use the app. Your previously
        created posts, comments, and likes will remain visible to other users
        but will no longer be associated with an active account. Other users
        will not be able to start new conversations with you.
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        6. Your Rights
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        You have the right to:{"\n"}- Access your personal data{"\n"}- Delete
        your posts and comments{"\n"}- Delete your account directly from the
        app via Settings &gt; Delete Account{"\n"}- Opt out of providing an
        email address
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        7. Children&apos;s Privacy
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        JellyDrop is not intended for children under 4 years of age. We do not
        knowingly collect personal information from children under 4.
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        8. Changes to This Policy
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        We may update this Privacy Policy from time to time. We will notify you
        of any changes by updating the &quot;Last Updated&quot; date at the top of this
        policy.
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        9. Contact Us
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        If you have any questions about this Privacy Policy, please contact us
        at: jellydrop.app@gmail.com
      </Text>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  lastUpdated: {
    fontSize: 13,
    marginBottom: 16,
  },
  heading: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 24,
    marginBottom: 8,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 8,
  },
  bold: {
    fontWeight: "600",
  },
  bottomSpacer: {
    height: 40,
  },
});
